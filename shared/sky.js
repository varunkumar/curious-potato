import { voiceCalibration } from './voice-calibration.js';
import { animateSpud } from './sky-spud.js';
import { icons, setIcon, toolbarHelp } from './sky-controls.js';
import { createSound } from './sound.js';
import { mountButtons } from './buttons.js';
import { mountHelp } from './help.js';
import { mountShare } from './share.js';
import { fresh, flight } from './rounds.js';

export const $ = (id) => document.getElementById(id);
export const say = (message) => ($('feedback').textContent = message);
export function button(parent, text, fn) {
  const el = document.createElement('button');
  if (parent === 'actions' && Object.hasOwn(icons, text)) setIcon(el, text);
  else el.textContent = text;
  el.onclick = fn;
  $(parent).append(el);
  return el;
}

export function game({
  worlds,
  skills,
  sections,
  generate,
  render,
  input,
  stop,
  ambience,
  controlledAdvance = false,
}) {
  const name = document.querySelector('h1').textContent;
  const mascot = animateSpud(document.querySelector('h1 canvas'));
  for (const el of document.querySelectorAll('footer button')) setIcon(el, el.textContent.trim());
  let playback, stopAmbience;
  function syncAmbience() {
    if (!ambience) return;
    if (
      !playback ||
      paused ||
      ctx ||
      won ||
      !$('effects').checked ||
      document.hidden ||
      $('permission').open
    ) {
      stopAmbience?.();
      stopAmbience = undefined;
    } else stopAmbience ??= ambience(...playback);
  }
  const sound = createSound({
    onAudioChange(audio, output, muted) {
      playback = muted ? null : [audio, output];
      syncAmbience();
    },
  });
  mountButtons(sound);
  mountHelp({
    title: 'How to play ' + name,
    sections: [...sections, toolbarHelp],
    onOpen: () => pause(true),
  });
  mountShare({ name, lines: () => [worlds[w], skills[w][k], won ? 'Complete!' : 'Try this round'] });
  let quiet = false;
  const prefix = 'sky:' + name;
  function read(key, fallback) {
    try {
      return JSON.parse(localStorage.getItem(prefix + key)) ?? fallback;
    } catch {
      return fallback;
    }
  }
  function save(key, value) {
    try {
      localStorage.setItem(prefix + key, JSON.stringify(value));
    } catch {
      /* Memory only. */
    }
  }
  for (const id of ['music', 'effects']) {
    $(id).checked = read(id, true);
    $(id).onchange = () => {
      save(id, $(id).checked);
      syncAmbience();
    };
  }
  const complete = new Set(read('complete', []));
  let w = 0,
    k = 0,
    round,
    won = false,
    paused = false,
    stream,
    ctx,
    frame,
    epoch = 0,
    beat = 0,
    started = false;
  const history = new Map();
  const notes =
    name === 'Pip Hops'
      ? [294, 0, 440, 330, 0, 392, 0, 220]
      : [220, 330, 494, 0, 392, 247, 294, 0, 440, 0, 330, 0];
  if (ambience) document.addEventListener('keydown', () => sound.unlock());
  document.addEventListener('click', () => {
    sound.unlock();
    started = true;
  });
  setInterval(() => {
    if (quiet || !started || paused || ctx || !$('music').checked || document.querySelector('dialog[open]'))
      return;
    const pitch = notes[beat++ % notes.length];
    if (pitch)
      sound.playNote(pitch, { instrument: ['guitar', 'strings', 'guitar', 'strings'][w], backing: true });
  }, 460);
  function fx(freq = 523, cue = false, instrument = 'xylophone') {
    if ((!ctx || cue) && !paused && $('effects').checked) sound.playNote(freq, { instrument });
  }
  function closeMic() {
    epoch++;
    cancelAnimationFrame(frame);
    stream?.getTracks().forEach((t) => t.stop());
    stream = null;
    ctx?.close();
    ctx = null;
    $('mic').setAttribute('aria-pressed', 'false');
    $('mic').disabled = won;
    $('level').textContent = '';
    input(null, 0);
    syncAmbience();
  }
  async function listen() {
    const id = ++epoch;
    try {
      ctx = new AudioContext();
      syncAmbience();
      await ctx.resume();
      if (id !== epoch) return;
      const source = await navigator.mediaDevices.getUserMedia({
        audio: { autoGainControl: false, echoCancellation: true, noiseSuppression: false },
      });
      if (id !== epoch) {
        source.getTracks().forEach((t) => t.stop());
        return;
      }
      stream = source;
      source.getAudioTracks()[0].onended = closeMic;
      const meter = ctx.createAnalyser();
      ctx.createMediaStreamSource(source).connect(meter);
      const data = new Float32Array(meter.fftSize);
      $('mic').setAttribute('aria-pressed', 'true');
      const calibrate = voiceCalibration();
      const indicator = document.createElement('meter');
      indicator.setAttribute('aria-label', 'Microphone input level');
      const message = document.createElement('span');
      $('level').replaceChildren(message, indicator);
      const start = performance.now();
      let last = start,
        level = 0;
      function report(text) {
        if (message.textContent !== text) message.textContent = text;
      }
      function sample(now) {
        frame = requestAnimationFrame(sample);
        const dt = Math.min(60, now - last),
          time = now - start;
        last = now;
        meter.getFloatTimeDomainData(data);
        const rms = Math.sqrt(data.reduce((s, x) => s + x * x, 0) / data.length);
        level = 0.68 * level + 0.32 * rms;
        // A logarithmic scale keeps soft sounds visible.
        indicator.value = Math.max(0, 1 + Math.log10(Math.max(level, 0.00001)) / 5);
        const { prompt, noise, hum } = calibrate(rms, time, dt);
        if (prompt) {
          report(prompt);
        } else if (won) {
          report('Mic on · Ready for the next round');
        } else {
          const direction = flight(Math.max(0, level - noise), hum - noise);
          report(
            'Mic on · ' +
              (name === 'Math Copter' ? ['↑ Climb', 'Hum · Hover', '↓ Descend'] : ['Loud', 'Hum', 'Quiet'])[
                direction + 1
              ],
          );
          input(direction, dt);
        }
      }
      frame = requestAnimationFrame(sample);
    } catch {
      if (id === epoch) {
        closeMic();
        say('Microphone unavailable. Use the buttons.');
      }
    }
  }
  $('mic').onclick = () => {
    if (ctx) return closeMic();
    if (won || paused) return;
    $('permission').returnValue = '';
    $('permission').showModal();
    syncAmbience();
  };
  $('permission').onclose = () => {
    if (!paused && $('permission').returnValue === 'yes') {
      stop?.();
      listen();
    } else syncAmbience();
  };
  function pause(value) {
    paused = value;
    syncAmbience();
    if (value) {
      closeMic();
      stop?.();
    }
    $('scene').classList.toggle('paused', value);
    for (const id of ['scene', 'actions', 'mic']) $(id).inert = value;
    setIcon($('pause'), value ? 'Resume' : 'Pause');
    mascot.pause(value);
    if (value) say('Paused');
    else say('');
  }
  function finish(message) {
    complete.add(w + '-' + k);
    save('complete', [...complete]);
    $('skill').selectedOptions[0].textContent = k + 1 + ' · ' + skills[w][k] + ' ✓';
    mascot.celebrate();
    won = true;
    input(null, 0);
    syncAmbience();
    fx(880);
    say(message);
    $('mic').disabled = !ctx;
    $('actions').replaceChildren();
    if (controlledAdvance) {
      $('next').disabled = false;
      $('scene').focus({ preventScroll: true });
    } else $('next').focus({ preventScroll: true });
  }
  function play(retry = false) {
    // Keep the stream and calibration. Each round creates its own input state.
    stop?.();
    pause(false);
    won = false;
    if (controlledAdvance) $('next').disabled = true;
    syncAmbience();
    $('mic').disabled = false;
    const key = w + '-' + k,
      recent = history.get(key) || read('recent' + key, []);
    if (!retry) {
      round = fresh((seed) => generate(w, k, seed), recent, Math.floor(Math.random() * 2 ** 32));
      history.set(key, [round.key, ...recent.filter((old) => old !== round.key)].slice(0, 5));
      save('recent' + key, history.get(key));
    }
    $('actions').replaceChildren();
    $('tiles').replaceChildren();
    $('art').style.filter = 'hue-rotate(' + [0, 24, -28, 55][w] + 'deg)';
    render(round, { finish, fx, w, k, quiet: (value) => (quiet = value) });
  }
  function options(id, list) {
    $(id).replaceChildren(
      ...list.map(
        (text, i) =>
          new Option(i + 1 + ' · ' + text + (id === 'skill' && complete.has(w + '-' + i) ? ' ✓' : ''), i),
      ),
    );
  }
  $('clear').onclick = () => {
    complete.clear();
    history.clear();
    skills.forEach((list, i) => list.forEach((_, j) => save('recent' + i + '-' + j, [])));
    save('complete', []);
    options('skill', skills[w]);
    $('skill').value = k;
    say('Practice history cleared.');
  };
  options('world', worlds);
  function change() {
    options('skill', skills[w]);
    $('world').value = w;
    $('skill').value = k;
    play();
  }
  $('world').onchange = () => {
    w = +$('world').value;
    k = 0;
    change();
  };
  $('skill').onchange = () => {
    k = +$('skill').value;
    play();
  };
  $('next').onclick = () => {
    if (++k === skills[w].length) {
      k = 0;
      w = (w + 1) % worlds.length;
    }
    change();
  };
  $('retry').onclick = () => play(true);
  $('another').onclick = () => play();
  $('pause').onclick = () => pause(!paused);
  addEventListener('pagehide', () => pause(true));
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pause(true);
  });
  change();
}
