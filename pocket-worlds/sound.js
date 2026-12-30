// Sound is made here, but for the few animal recordings in places.js. It plays into the shared mixer, so Mute stops it.
// sounds/places.js says what each scene has. The other files in sounds/ make the samples.
import { SR, rand, pick } from './sounds/dsp.js';
import { ENGINES, newRevs, rev } from './sounds/machines.js';
import { MAKERS, PLACES, RECORDINGS, SCORE, TEMPO, engineSounds } from './sounds/places.js';

const AHEAD = 0.2; // seconds of sound that are ready, so a slow frame makes no hole

// The level of each part. `quiet` is true with the help panel open or the tab hidden.
export function mixOf(id, { rain = false, quiet = false } = {}) {
  const p = PLACES[id] ?? PLACES.street, on = quiet ? 0 : 1;
  return { place: on, engine: p.engine ? on : 0, music: p.music ? on : 0, rain: rain ? on : 0 };
}

function createBank(ctx) {
  const ready = new Map(), wanted = [];
  // A recording is silent until its file arrives. One try is enough: a lost file costs only that sound.
  const asked = new Set();
  const load = (name) => {
    if (asked.has(name)) return;
    asked.add(name);
    fetch(`/pocket-worlds/sounds/${name}.mp3`).then((r) => r.arrayBuffer()).then((data) => ctx.decodeAudioData(data)).then((buffer) => ready.set(name, [buffer])).catch(() => {});
  };
  const make = (name) => {
    const samples = MAKERS[name](), buffer = ctx.createBuffer(1, samples.length, SR);
    buffer.copyToChannel(samples, 0);
    const list = ready.get(name) ?? [];
    ready.set(name, [...list, buffer]);
    return buffer;
  };
  return {
    get: (name) => {
      if (ready.has(name)) return pick(ready.get(name));
      if (!RECORDINGS.includes(name)) return make(name);
      load(name);
      return null;
    },
    want: (name, takes) => { if (RECORDINGS.includes(name)) return load(name); for (let i = ready.get(name)?.length ?? 0; i < takes; i++) wanted.push([name, takes]); },
    work() { // one sound in each frame, so the picture does not stop
      while (wanted.length) { const [name, takes] = wanted.shift(); if ((ready.get(name)?.length ?? 0) < takes) { make(name); return; } }
    },
  };
}

// The sound of one scene, from its bed to its engine.
function createStage(ctx, output, bank, id) {
  const place = PLACES[id] ?? PLACES.street, spec = ENGINES[place.engine];
  const gain = (value, to) => { const g = ctx.createGain(); g.gain.value = value; if (to) g.connect(to); return g; };
  const filter = (type, frequency, Q, boost, to) => { const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = frequency; f.Q.value = Q; f.gain.value = boost; f.connect(to); return f; };
  const bus = gain(0, output), wet = ctx.createConvolver();
  const [long, tone] = place.room, echo = ctx.createBuffer(2, Math.round(long * ctx.sampleRate), ctx.sampleRate);
  for (let c = 0; c < 2; c++) {
    const data = echo.getChannelData(c); let soft = 0;
    for (let i = 0; i < data.length; i++) { const t = i / data.length, k = Math.min(1, tone / ctx.sampleRate * 4 * (1 - 0.7 * t)); soft += (rand(-1, 1) - soft) * k; data[i] = soft * (1 - t) ** 2 * Math.exp(-3 * t); }
  }
  wet.buffer = echo;
  wet.connect(gain(0.8, bus));

  // Two copies of a loop, far apart in time, make it wide.
  const bedOf = (name, level, to = bus) => {
    const g = gain(level, to), buffer = bank.get(name);
    const sources = [-0.75, 0.75].map((side, i) => {
      const source = ctx.createBufferSource(), pan = ctx.createStereoPanner();
      source.buffer = buffer; source.loop = true; pan.pan.value = side;
      source.connect(pan).connect(g); source.start(0, buffer.duration * i * 0.47);
      return source;
    });
    return { g, level, stop: () => { for (const s of sources) s.stop(); g.disconnect(); } };
  };
  const waiting = [...place.beds], beds = [];

  function play(name, level, { far = 0, at = ctx.currentTime, rate = rand(0.95, 1.05), pan = 0, to = null } = {}) {
    const buffer = bank.get(name);
    if (!buffer) return;
    const source = ctx.createBufferSource(), g = ctx.createGain();
    source.buffer = buffer;
    source.playbackRate.value = rate;
    g.gain.value = level;
    source.connect(g);
    const nodes = [g];
    if (to) g.connect(to);
    else {
      const side = ctx.createStereoPanner(), dull = filter('lowpass', 14000 * (1 - far) ** 1.5 + 1500, 0.5, 0, side);
      side.pan.value = pan;
      g.connect(dull);
      side.connect(gain(1 - far * 0.6, bus));
      const send = gain(far, wet);
      side.connect(send);
      nodes.push(dull, side, send);
    }
    source.onended = () => { for (const n of nodes) n.disconnect(); };
    source.start(Math.max(at, ctx.currentTime));
  }

  // The engine body: the pulses go through resonances, and the throttle opens the sound.
  const motor = gain(0, bus), open = filter('lowpass', spec?.dull ?? 6000, 0.6, 0, filter('highpass', spec?.cut ?? 40, 0.7, 0, motor));
  let body = open;
  for (const [f, boost, q] of spec?.body ?? []) body = filter('peaking', f, q, boost, body);
  motor.connect(gain(0.12, wet));
  let toy = null;
  if (place.engine === 'toy') {
    const mixIn = filter('bandpass', 1500, 0.7, 0, body);
    toy = [[1, 'sawtooth', 0.5], [2.02, 'square', 0.16], [5.4, 'triangle', 0.2]].map(([ratio, type, level]) => { const o = ctx.createOscillator(); o.type = type; o.connect(gain(level, mixIn)); o.start(); return [o, ratio]; });
  }

  let revs = newRevs(), beat = 0, count = 0, joint = 0, step = 0, stepAt = 0;
  const due = place.life.map(([, from, to]) => rand(0.3, 1) * Math.min(to, from + 2));

  function run(dt, now, { speed, strain }) {
    const end = now + AHEAD;
    if (beat < now) beat = now + 0.01;
    if (joint < now) joint = now + 0.02;
    if (spec) {
      revs = rev(revs, dt, { speed, strain }, spec);
      const idle = 1 - Math.min(1, revs.v * 3);
      open.frequency.setTargetAtTime(spec.dull + (spec.bright - spec.dull) * revs.load, now, 0.05);
      motor.gain.setTargetAtTime(place.engineLevel * (0.55 + 0.45 * revs.load + idle * 0.15), now, 0.05);
      while (beat < end) {
        count++;
        const weak = count % 2 ? 1 - spec.lope * (0.4 + idle * 0.6) : 1, missed = Math.random() < spec.miss * (1.1 - revs.load * 0.8) ? 0.25 : 1;
        play(spec.pulse, weak * missed * rand(0.82, 1), { at: beat, to: body, rate: rand(0.97, 1.03) + revs.load * 0.06 });
        beat += (1 + rand(-1, 1) * spec.jitter * (1 + idle * 1.6) + (missed < 1 ? 0.06 : 0)) / revs.hz;
      }
      return;
    }
    revs.v += (speed - revs.v) * (1 - Math.exp(-dt / 0.3));
    const v = revs.v, pace = Math.max(v, speed * 0.5, 0.2); // `pace` keeps the first beats close after a stop
    motor.gain.setTargetAtTime(place.engine && v > 0.03 ? place.engineLevel : 0, now, 0.06);
    if (toy) {
      for (const [o, ratio] of toy) o.frequency.setTargetAtTime(ratio * (90 + 330 * Math.sqrt(v) + strain * 120 + 14 * Math.sin(now * 2.1) + 6 * Math.sin(now * 13)), now, 0.04);
      while (v > 0.05 && joint < end) { for (const late of [0, 0.045 / pace]) play('tick', 0.55, { at: joint + late, to: motor }); joint += 0.42 / pace * rand(0.98, 1.02); }
    }
    if (place.engine === 'train' && v > 0.05) {
      // The wheels turn 1.81 times in one second at speed 1. Each turn has four beats of steam.
      while (beat < end) { count++; play(count % 4 ? 'softChuff' : 'chuff', (count % 4 ? 0.62 : 1) * rand(0.88, 1) * (0.75 + 0.25 / pace), { at: beat, to: motor, rate: rand(0.96, 1.04) }); beat += 1 / (7.23 * pace); }
      while (joint < end) { play('clack', 0.95, { at: joint, to: motor }); play('clack', 0.5, { at: joint + 0.34 / pace, to: motor, rate: 0.9 }); joint += 1.1 / pace; }
    }
  }
  function music(now, speed) {
    const length = 15 / TEMPO;
    if (stepAt < now) stepAt = now + 0.03;
    for (; stepAt < now + AHEAD; stepAt += length, step = (step + 1) % 64) {
      for (const [name, level, steps, pitch] of SCORE) {
        const i = steps.indexOf(step);
        if (i < 0 || (!speed && !(name === 'bigDrum' && step % 8 === 0))) continue; // stopped: only a slow heart beat
        play(name, level * rand(0.9, 1), { at: stepAt + (name === 'parai' ? rand(0, 0.008) : 0), far: name === 'hey' ? 0.4 : 0.18, pan: name === 'parai' ? 0.3 : name === 'rim' ? -0.35 : 0, rate: 2 ** ((pitch?.[i] ?? 0) / 12) });
      }
    }
  }

  for (const name of engineSounds(place.engine)) bank.want(name, 6);
  if (place.music) for (const [name] of SCORE) bank.want(name, 2);
  for (const [name] of Object.values(place.acts).flat()) if (name !== 'boom') bank.want(name, 1);
  for (const [names] of place.life) for (const name of names) bank.want(name, 2);

  return {
    id,
    bus,
    act(name) { for (const [sound, level, far, late = 0] of place.acts[name] ?? []) play(sound, level, { far, at: ctx.currentTime + late, pan: rand(-0.15, 0.15) }); },
    update(dt, { speed, strain, levels }) {
      const now = ctx.currentTime;
      if (waiting.length) { // a recorded bed waits for its file
        const [name, level, moves] = waiting.shift();
        if (bank.get(name)) beds.push({ ...bedOf(name, 0), level, moves }); else waiting.push([name, level, moves]);
      }
      for (const bed of beds) bed.g.gain.setTargetAtTime(bed.level * (bed.moves ? Math.min(1.5, revs.v) : 1), now, 0.12);
      if (levels.engine || beds.some((b) => b.moves)) run(dt, now, { speed, strain });
      if (levels.music) music(now, speed);
      place.life.forEach(([names, from, to, level, far], i) => {
        due[i] -= dt;
        if (due[i] > 0) return;
        due[i] = rand(from, to);
        play(pick(names), level * rand(0.6, 1), { far, pan: rand(-0.8, 0.8) });
      });
    },
    bedOf,
    play,
    end() { // fades out, then lets go of all its nodes
      bus.gain.setTargetAtTime(0, ctx.currentTime, 0.12);
      setTimeout(() => { for (const b of beds) b.stop(); for (const [o] of toy ?? []) o.stop(); bus.disconnect(); }, 900);
    },
  };
}

export function createStudioSound() {
  let ctx = null, output = null, bank = null, stage = null, wetBus = null, muted = false, storm = 6;
  const lastCue = {};
  const attach = (context, mixer, silent) => {
    if (context !== ctx) { bank = null; stage = null; wetBus = null; }
    ctx = context; output = mixer; muted = silent;
  };
  // `audio` is the scene id. `speed`: 0 stop, 1 go, 2.2 fast. `strain` is 0 to 1: bumps and jumps rev the engine.
  function update(dt, { audio, speed = 1, rain = false, quiet = false, strain = 0 }) {
    if (!ctx || (!stage && (quiet || muted))) return;
    bank ??= createBank(ctx);
    if (stage?.id !== audio && !quiet) { stage?.end(); stage = createStage(ctx, output, bank, audio); }
    const levels = mixOf(audio, { rain, quiet }), now = ctx.currentTime;
    stage.bus.gain.setTargetAtTime(levels.place, now, quiet ? 0.04 : 0.15);
    if (rain && !quiet && !wetBus) { wetBus = ctx.createGain(); wetBus.gain.value = 0; wetBus.connect(output); stage.bedOf('rain', 0.6, wetBus); bank.want('thunder', 2); }
    wetBus?.gain.setTargetAtTime(levels.rain, now, quiet ? 0.04 : 0.4);
    if (quiet || muted) return;
    bank.work();
    stage.update(dt, { speed, strain, levels });
    if (rain && (storm -= dt) < 0) { storm = rand(16, 40); stage.play('thunder', rand(0.2, 0.4), { far: 0.4, pan: rand(-0.6, 0.6) }); }
  }
  // Plays the sound of an event. The scene decides what it is: a bell in the market, an appeal in the cricket lane.
  function cue(name) {
    if (!stage || muted || stage.bus.gain.value < 0.05) return;
    if (ctx.currentTime - (lastCue[name] ?? -1) < 0.07) return;
    lastCue[name] = ctx.currentTime;
    stage.act(name);
  }
  const buttons = Object.fromEntries(['splash', 'hit', 'horn', 'roar', 'trumpet', 'call', 'whistle', 'cheer'].map((name) => [name, () => cue(name)]));
  return { ...buttons, attach, update, cue };
}
