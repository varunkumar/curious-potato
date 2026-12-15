// Record and replay. All times are in seconds, on a clock that the caller gives.
import { MAX_SECONDS } from './song.js';

const GAP = 0.5; // between the end of the tune and a new take
const AHEAD = 0.15; // sounds are asked for this early, so that they start on time
const TAIL = 0.8; // wait after the last note
const STALL = 1; // a longer gap between frames stops the replay

// `backing` gives the sounds under the tune, as { t, ... } in time order.
export function createComposer(song, backing = () => []) {
  let mode = 'idle';
  let base = 0;
  let origin = null;
  let queue = [];
  let under = [];
  let askedUnder = 0;
  let asked = 0;
  let shown = 0;
  let last = 0;
  let cursor = 0; // where play starts, and where a new take goes

  // The notes before the place have already sounded.
  function start(now) {
    mode = 'play';
    queue = song.notes.filter((entry) => entry.t >= cursor);
    under = backing().filter((event) => event.t >= cursor);
    asked = shown = askedUnder = 0;
    origin = now - cursor;
    last = now;
  }

  return {
    instrument: 'voice',
    get mode() { return mode; },
    get cursor() { return Math.min(cursor, song.end); },
    seek(t, now) {
      cursor = Math.max(0, Math.min(song.end, t));
      if (mode === 'record') mode = 'idle';
      else if (mode === 'play') start(now);
    },
    position(now) {
      if (mode === 'play') return now - origin;
      return mode === 'record' && origin !== null ? now - origin : null;
    },
    record() {
      mode = 'record';
      // A place inside the tune adds notes there. If not, the take goes after the end.
      const inside = cursor > 0 && cursor < song.end;
      base = inside ? cursor : song.notes.length ? song.end + GAP : 0;
      origin = null;
    },
    play(now) {
      if (!song.notes.length) return;
      // At the end of the tune, play starts again from the start.
      if (cursor >= song.end) cursor = 0;
      start(now);
    },
    stop() { mode = 'idle'; },
    sung(note, now) {
      if (mode !== 'record') return;
      // The first note of a take sets its start.
      origin ??= now - base;
      if (now - origin > MAX_SECONDS) mode = 'idle';
      else song.add({ t: now - origin, note, inst: this.instrument });
    },
    // The notes and the backing to sound (with their delay) and the notes to show in this frame.
    tick(now) {
      const schedule = [];
      const show = [];
      const back = [];
      if (mode === 'record' && origin !== null && now - origin > MAX_SECONDS) mode = 'idle';
      if (mode !== 'play') return { schedule, show, back };
      const stalled = now - last > STALL;
      last = now;
      if (stalled) {
        mode = 'idle';
        return { schedule, show, back };
      }
      const position = now - origin;
      cursor = Math.max(0, position);
      while (asked < queue.length && queue[asked].t <= position + AHEAD) {
        const entry = queue[asked++];
        schedule.push({ ...entry, delay: Math.max(0, entry.t - position) });
      }
      while (askedUnder < under.length && under[askedUnder].t <= position + AHEAD) {
        const event = under[askedUnder++];
        back.push({ ...event, delay: Math.max(0, event.t - position) });
      }
      while (shown < queue.length && queue[shown].t <= position) show.push(queue[shown++]);
      if (shown === queue.length && position > song.end + TAIL) {
        mode = 'idle';
        cursor = 0;
      }
      return { schedule, show, back };
    },
  };
}
