// A low engine tone and a rush of air pulse together as the blades pass.
export function rotor(ctx, output) {
  const engine = ctx.createOscillator();
  engine.type = 'triangle';
  engine.frequency.value = 83;
  const air = ctx.createBufferSource();
  air.buffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const samples = air.buffer.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
  air.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 600;
  const pulse = ctx.createOscillator();
  pulse.frequency.value = 12;
  const depth = ctx.createGain();
  depth.gain.value = 0.031;
  const blades = ctx.createGain();
  blades.gain.value = 0.036;
  const level = ctx.createGain();
  level.gain.value = 0;
  pulse.connect(depth).connect(blades.gain);
  air.connect(filter).connect(blades);
  engine.connect(blades).connect(level).connect(output);
  const sources = [pulse, engine, air];
  for (const source of sources) source.start();
  level.gain.setTargetAtTime(1, ctx.currentTime, 0.08);
  return () => {
    level.gain.setTargetAtTime(0, ctx.currentTime, 0.015);
    for (const source of sources) source.stop(ctx.currentTime + 0.1);
    engine.onended = () => level.disconnect();
  };
}
