// The start value of each slider, and the words for the prompt when a person moved one.
export const TUNE = { brightness: 1, sun: 0, glow: 0.45, zoom: 1, turn: 0, tilt: 0, speed: 1 };

export function tuneWords(values = TUNE) {
  const { brightness, sun, glow, zoom, turn, tilt, speed } = { ...TUNE, ...JSON.parse(JSON.stringify(values)) };
  return {
    light: [brightness !== 1 && `exposure ${brightness} times normal`, sun !== 0 && `sun turned ${sun} degrees`, glow !== TUNE.glow && `bloom strength ${glow}`].filter(Boolean),
    camera: [zoom !== 1 && `distance ${zoom} times normal`, turn !== 0 && `turned ${turn} degrees around the subject`, tilt !== 0 && `tilted ${tilt} degrees`].filter(Boolean),
    motion: [speed !== 1 && (speed === 0 ? 'the action is paused' : `speed ${speed} times normal`)].filter(Boolean),
  };
}
