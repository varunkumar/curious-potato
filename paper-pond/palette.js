// The colors of the two times of day. Shader colors are [r, g, b] from 0 to 1.
export const MOODS = ['rise', 'set'];

export const PALETTES = {
  set: {
    zenith: [0.1, 0.11, 0.3], mid: [0.6, 0.25, 0.42], horizon: [1, 0.6, 0.26], sun: [1, 0.76, 0.42],
    deep: [0.04, 0.1, 0.2], shallow: [0.1, 0.22, 0.31], light: 0xffa866, sky: 0xb86a8c, flat: ['#c4694f', '#1e3a52'],
  },
  rise: {
    zenith: [0.3, 0.42, 0.68], mid: [0.94, 0.6, 0.68], horizon: [1, 0.84, 0.52], sun: [1, 0.9, 0.68],
    deep: [0.08, 0.18, 0.28], shallow: [0.18, 0.36, 0.44], light: 0xffd2a0, sky: 0xe6a0b4, flat: ['#e6a487', '#27506a'],
  },
};

// The mood of a visit: ?sun=rise or ?sun=set, else random.
export function pickMood(search = '', random = Math.random) {
  const asked = new URLSearchParams(search).get('sun');
  return MOODS.includes(asked) ? asked : MOODS[random() < 0.5 ? 0 : 1];
}
