import { pitch } from './music.js';
import { sound } from './audio.js';

export function devices({ press, lift, pedal, clear, status }) {
  const midi = document.querySelector('#midi');
  const mic = document.querySelector('#mic');
  let generation = 0;
  let cleanup;

  function stop(message = '') {
    generation++;
    cleanup?.();
    cleanup = null;
    clear();
    midi.ariaPressed = mic.ariaPressed = 'false';
    status.textContent = message;
  }

  async function connect(button) {
    const enabled = button.ariaPressed === 'true';
    stop();
    if (enabled) return;
    button.ariaPressed = 'true';
    const token = generation;
    status.textContent = 'Connecting…';
    const ctx = sound.unlock();
    try {
      if (button === midi) {
        if (!navigator.requestMIDIAccess) return stop('MIDI unavailable');
        // Add ?midimon to the page address to see the raw MIDI messages in the footer.
        const monitor = new URLSearchParams(location.search).has('midimon');
        const access = await navigator.requestMIDIAccess(monitor ? { sysex: true } : undefined);
        if (token !== generation) return;
        let inputs = [];
        const recent = [];
        function detach() {
          for (const input of inputs) input.onmidimessage = null;
        }
        function attach() {
          detach();
          clear();
          inputs = [...access.inputs.values()].filter(port => port.state === 'connected');
          status.textContent = inputs.map(port => port.name || 'MIDI').join(', ') || 'Waiting for MIDI';
          for (const input of inputs) {
            input.onmidimessage = ({ data }) => {
              const [code, key, value] = data;
              // Skip the clock (F8) and active sensing (FE) messages. They repeat all the time.
              if (monitor && code !== 0xF8 && code !== 0xFE) {
                recent.push([...data.slice(0, 8)].map(byte => byte.toString(16).padStart(2, '0')).join(' '));
                if (recent.length > 4) recent.shift();
                status.textContent = recent.join(' | ');
              }
              const number = code & 15;
              const channel = input.id + '/' + number;
              const id = channel + '/' + key;
              const type = code >> 4;
              // Style Out sends the drums on channels 9 and 10. Their notes are not pitches.
              const drums = number === 8 || number === 9;
              if (type === 9 && value) { if (!drums) press(id, key, value / 127, channel); }
              else if (type === 8 || type === 9) lift(id);
              else if (type === 11 && key === 64) pedal(channel, value >= 64);
              else if (type === 11 && [120, 123].includes(key)) clear();
            };
          }
        }
        access.onstatechange = ({ port }) => {
          if (port.type === 'input' && inputs.includes(port) !== (port.state === 'connected')) attach();
        };
        cleanup = () => { access.onstatechange = null; detach(); };
        attach();
        return;
      }
      if (!navigator.mediaDevices?.getUserMedia) return stop('Microphone unavailable');
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
      });
      const close = () => stream.getTracks().forEach(track => track.stop());
      if (generation !== token) return close();
      cleanup = close;
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = ctx.sampleRate > 96000 ? 8192 : 4096;
      source.connect(analyser);
      const samples = new Float32Array(analyser.fftSize);
      let previous, current;
      status.textContent = 'Listening · Single notes';
      const timer = setInterval(() => {
        analyser.getFloatTimeDomainData(samples);
        const note = pitch(samples, ctx.sampleRate);
        if (note === previous && current !== note) {
          lift('mic');
          if (note !== null) press('mic', note);
          current = note;
        }
        previous = note;
      }, 32);
      stream.oninactive = () => { if (generation === token) stop(); };
      cleanup = () => { clearInterval(timer); source.disconnect(); close(); };
    } catch {
      if (token === generation) stop(button === midi ? 'MIDI access failed' : 'Microphone access failed');
    }
  }
  midi.onclick = () => connect(midi);
  mic.onclick = () => connect(mic);
  addEventListener('pagehide', () => stop());
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });
  return stop;
}
