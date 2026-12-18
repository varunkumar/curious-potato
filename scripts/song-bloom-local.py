"""Create a local Song Bloom note file from a recording."""
import hashlib
import json
from pathlib import Path
import subprocess
import sys

import numpy as np
import onnxruntime as ort
import essentia.standard as es


def decode(path):
    raw = subprocess.check_output([
        'ffmpeg', '-v', 'error', '-i', str(path), '-ac', '1',
        '-ar', '44100', '-f', 'f32le', '-'
    ])
    return np.frombuffer(raw, dtype=np.float32)


def neural(samples):
    # Basic Pitch uses 172 frames per window. Keep the center 142.
    model = next(Path(sys.prefix).glob('lib/python*/site-packages/basic_pitch/saved_models/*/nmp.onnx'))
    options = ort.SessionOptions()
    options.intra_op_num_threads = 3
    session = ort.InferenceSession(str(model), options, providers=['CPUExecutionProvider'])
    audio = np.pad(samples, (15 * 256, 43844))
    frames = []
    for start in range(0, len(samples), 142 * 256):
        window = audio[start:start + 43844].reshape(1, -1, 1)
        notes, = session.run(['StatefulPartitionedCall:1'], {'serving_default_input_2:0': window})
        frames.append(notes[0, 15:-15])
    return np.concatenate(frames)[:len(samples) // 256]


def events(pitches, step):
    # Smooth short pitch changes before we test the note length.
    radius = round(.035 / step)
    windows = np.lib.stride_tricks.sliding_window_view(np.pad(pitches, radius), 2 * radius + 1)
    pitches = np.median(windows, axis=1)
    result = []
    for i, pitch in enumerate(pitches):
        if not 21 <= pitch <= 108:
            continue
        if result and result[-1][2] == pitch and i - result[-1][1] <= 0.035 / step:
            result[-1][1] = i + 1
        else:
            result.append([i, i + 1, int(pitch)])
    return [[round(a * step, 4), round(b * step, 4), p]
            for a, b, p in result if (b - a) * step > .06]


def transcribe(path):
    audio = decode(path)
    hz, _ = es.PredominantPitchMelodia(maxFrequency=2000, hopSize=128)(audio)
    midi = np.where(hz > 0, 69 + 12 * np.log2(np.maximum(hz, 1) / 440), 0)
    melody = events(np.rint(midi), 128 / 44100)
    print('MELODIA', len(melody))
    # Low-pass before downsampling to the model rate.
    scores = neural(es.LowPass(cutoffFrequency=9000)(audio)[::2])
    # Favor pitches near the predominant contour when several notes sound.
    target = midi[::4][:len(scores), None]
    weight = np.exp(-.5 * ((np.arange(21, 109) - target) / 1.5) ** 2)
    # Use the local register through gaps. This limits jumps to the bass.
    register = np.zeros_like(target)
    for start in range(0, len(target), 43):
        nearby = target[max(0, start - 172):start + 215]
        voiced = nearby[nearby > 0]
        if voiced.size:
            register[start:start + 43] = np.median(voiced)
    distance = np.abs(np.arange(21, 109) - register)
    prior = np.where(register > 0, np.exp(-.5 * (distance / 10) ** 2), .5)
    ranks = scores * (.05 + .6 * prior + weight)
    best = np.argmax(ranks, axis=1)
    pitches = np.where(ranks.max(axis=1) > .19, best + 21, 0)
    hybrid = events(pitches, 256 / 22050)
    print('Basic Pitch + MELODIA', len(hybrid))
    return dict(sha256=hashlib.sha256(path.read_bytes()).hexdigest(), melodia=melody, hybrid=hybrid)


if __name__ == '__main__':
    source, output = sys.argv[1:]
    data = transcribe(Path(source))
    with open(output, 'x') as dest:
        json.dump(data, dest)
