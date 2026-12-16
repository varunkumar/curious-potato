"""Estimate a tune from a Demucs stem and render two practice versions."""
from pathlib import Path
import sys

import numpy as np
import soundfile as sf
from scipy.ndimage import median_filter, gaussian_filter1d
from scipy.signal import resample_poly
import torch
import torchcrepe


def track(path):
    stereo, rate = sf.read(path, always_2d=True, dtype='float32')
    audio = resample_poly(stereo.mean(axis=1), 16000, rate)
    torch.set_num_threads(4)
    torch.manual_seed(0)
    np.random.seed(0)
    pitch, confidence = torchcrepe.predict(
        torch.from_numpy(audio)[None], 16000, 160, 80, 1950,
        decoder=torchcrepe.decode.weighted_argmax, batch_size=256,
        model='full', return_periodicity=True)
    # Measure level in each 10 ms step. Ignore quiet leakage between phrases.
    level = np.sqrt(np.mean(np.pad(audio ** 2, (0, 160 - len(audio) % 160)).reshape(-1, 160), axis=1))
    return pitch[0].numpy(), confidence[0].numpy(), level


def contour(hz, confidence, level):
    midi = 69 + 12 * np.log2(hz / 440)
    voiced = (confidence > .28) & (level > np.percentile(level, 95) * .08)
    floor = np.zeros_like(midi)
    # Favor the upper melodic line. Do not switch to a low chord in short rests.
    for i in range(0, len(hz), 25):
        area = slice(max(0, i - 160), i + 185)
        nearby = midi[area][voiced[area]]
        if len(nearby) >= 25:
            floor[i:i + 25] = np.percentile(nearby, 75) - 15
    voiced &= midi >= floor
    good = np.flatnonzero(voiced)
    if not len(good):
        return np.zeros_like(midi)
    smooth = median_filter(np.interp(np.arange(len(hz)), good, midi[good]), 5)
    # Bridge brief dropouts between similar pitches.
    for left, right in zip(good, good[1:]):
        if right - left <= 9 and abs(smooth[right] - smooth[left]) < 2:
            voiced[left:right] = True
    return np.where(voiced, smooth, 0)


def keys(curve):
    tones = np.rint(median_filter(curve, 9)).astype(int)
    for i in range(1, len(tones)):
        if abs(curve[i] - tones[i - 1]) < .68 and tones[i]:
            tones[i] = tones[i - 1]
    edges = np.r_[0, np.flatnonzero(np.diff(tones)) + 1, len(tones)]
    notes = []
    for start, end in zip(edges, edges[1:]):
        key = tones[start]
        if not key or end - start < 7:
            continue
        if notes and notes[-1][2] == key and start - notes[-1][1] <= 4:
            notes[-1][1] = end
        else:
            notes.append([start, end, key])
    return notes


def render(folder, curve, level):
    # Keep continuous pitch for slides. Use fixed pitches for the piano.
    n = len(curve) * 160
    envelope = gaussian_filter1d(np.where(curve > 0, np.sqrt(level), 0), 1)
    envelope /= max(.001, envelope.max())
    times = np.arange(n) / 160
    voiced = np.flatnonzero(curve)
    pitch = np.interp(times, voiced, curve[voiced]) if voiced.size else np.zeros(n)
    phase = np.cumsum(2 * np.pi * 440 / 16000 * 2 ** ((pitch - 69) / 12))
    glide = np.interp(times, np.arange(len(curve)), envelope) * np.sin(phase)
    sf.write(folder / 'Slides.wav', glide * .65, 16000)
    piano = np.zeros(n)
    names = 'C C# D D# E F F# G G# A A# B'.split()
    with (folder / 'Notes.txt').open('w') as sheet:
        print('Start (s)   End (s)   Estimated key', file=sheet)
        for start, end, key in keys(curve):
            print(f'{start / 100:8.2f}  {end / 100:8.2f}   {names[key % 12]}{key // 12 - 1}', file=sheet)
            chunk = piano[start * 160:(end + 15) * 160]
            t = np.arange(len(chunk)) / 16000
            angle = t * 2 * np.pi * 440 * 2 ** ((key - 69) / 12)
            fade = np.minimum(1, t * 200) * np.exp(-2 * t - 34 * np.maximum(0, t - (end - start) / 100))
            chunk += fade * (.5 * np.sin(angle) + .18 * np.sin(2.001 * angle) + .08 * np.sin(3 * angle))
    sf.write(folder / 'Piano.wav', piano / max(1, abs(piano).max()), 16000)


if __name__ == '__main__':
    source, dest = map(Path, sys.argv[1:])
    dest.mkdir()
    raw = track(source)
    np.savez(dest / 'track.npz', *raw)
    render(dest, contour(*raw), raw[2])
