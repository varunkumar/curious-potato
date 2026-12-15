// Store note events only for the current page.
export function looper({ record, repeat, erase, press, end, lights }) {
  let events = [];
  let origin, length, timer;
  const active = new Set();
  const playing = () => repeat.ariaPressed === 'true';
  const recording = () => record.ariaPressed === 'true';

  function stop() {
    clearTimeout(timer);
    record.ariaPressed = repeat.ariaPressed = 'false';
    repeat.disabled = erase.disabled = !events.length;
    for (const id of active) end(id);
    active.clear();
    lights();
  }

  function start() {
    stop();
    if (!events.length) return;
    repeat.ariaPressed = 'true';
    let index = 0;
    let base = performance.now();
    function tick() {
      const elapsed = performance.now() - base;
      while (index < events.length && events[index].time <= elapsed + 1) {
        const { id, note, velocity, instrument } = events[index++];
        if (note == null) {
          end(id);
          active.delete(id);
          lights();
        } else {
          active.add(id);
          press(id, note, velocity, 'loop', instrument);
        }
      }
      if (index === events.length) {
        timer = setTimeout(() => {
          for (const id of active) end(id);
          active.clear();
          index = 0;
          base += length;
          if (performance.now() - base > length) base = performance.now();
          tick();
        }, length - elapsed);
      } else timer = setTimeout(tick, events[index].time - elapsed);
    }
    tick();
  }

  function finish() {
    length = Math.max(400, performance.now() - origin);
    start();
  }

  record.onclick = () => {
    if (recording()) return finish();
    events = [];
    stop();
    origin = null;
    record.ariaPressed = 'true';
  };
  repeat.onclick = () => playing() ? stop() : start();
  erase.onclick = () => { events = []; stop(); };
  return {
    stop() {
      if (recording()) length = Math.max(400, performance.now() - origin);
      stop();
    },
    changeInstrument(instrument) {
      for (const event of events) event.instrument = instrument;
    },
    log(id, note, velocity, instrument) {
      if (!recording() || id === 'mic') return;
      if (origin === null) {
        if (note == null) return;
        origin = performance.now();
        timer = setTimeout(finish, 30000);
      }
      events.push({ id: 'loop/' + id, time: performance.now() - origin, note, velocity, instrument });
    },
  };
}
