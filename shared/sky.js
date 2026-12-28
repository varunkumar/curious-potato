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

export function landscape(extra = '') {
  $('art').innerHTML = `<svg viewBox="0 0 900 360" preserveAspectRatio="none" aria-hidden="true">
  <g fill="#fff" opacity=".75">${[60, 350, 720].map((x, i) => `<path transform="translate(${x} ${76 + (i % 2) * 65})" d="M0 0q0-23 32-20q25-65 78-10q45-8 50 30Z"/>`).join('')}</g>
  <path fill="#89b7cb" d="M0 270L178 124 340 270 550 145 720 250 860 150 900 180V360H0Z"/>
  <path fill="#effffa" d="M118 174L178 124 239 179 186 160 168 178 153 163Z"/>
  <path fill="#409f97" d="M0 240Q125 170 360 304Q620 166 900 246V360H0Z"/>
  <path fill="#257979" d="M0 260Q220 365 440 283T900 295V360H0Z"/>
  <path fill="#65c9d3" d="M0 317H900V360H0Z"/>
  <path stroke="#defbff" stroke-width="5" stroke-linecap="round" d="M50 334h85m150 7h40m170-12h125m80 14h48"/>${extra}</svg>`;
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
        audio: { autoGainControl: false, echoCancellation: true },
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
      let last = performance.now(),
        start = last,
        noise = 0,
        hum = 0,
        level = 0;
      function report(text) {
        if ($('level').textContent !== text) $('level').textContent = text;
      }
      function sample(now) {
        frame = requestAnimationFrame(sample);
        const dt = Math.min(60, now - last),
          time = now - start;
        last = now;
        meter.getFloatTimeDomainData(data);
        level = 0.68 * level + 0.32 * Math.sqrt(data.reduce((s, x) => s + x * x, 0) / data.length);
        if (time < 1800) {
          report('Listening · Stay quiet');
          if (time > 1100) noise = Math.max(noise, level);
        } else if (time < 4400) {
          report('Hum steadily now');
          if (time > 2700) hum += 0.08 * (level - hum);
        } else if (hum < Math.max(0.0005, noise * 2)) {
          closeMic();
          say('Try Voice again in a quiet place, or use the buttons.');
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
    closeMic();
    fx(880);
    say(message);
    $('mic').disabled = true;
    $('actions').replaceChildren();
    if (controlledAdvance) {
      $('next').disabled = false;
      $('scene').focus({ preventScroll: true });
    } else $('next').focus({ preventScroll: true });
  }
  function play(retry = false) {
    closeMic();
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
