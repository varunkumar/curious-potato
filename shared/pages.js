// The one list of pages. The head tags, the home page and the tests read it.
export const SITE = {
  name: 'Curious Potato',
  url: 'https://curious-potato.varunkumar.dev',
  analyticsId: 'G-TJWVHSE8P7',
};

export const GROUPS = [
  { id: 'make', name: 'Make a scene' },
  { id: 'music', name: 'Make music' },
  { id: 'play', name: 'Play and puzzle' },
  { id: 'calm', name: 'Watch and relax' },
];

export const HOME = {
  path: '/',
  name: SITE.name,
  title: SITE.name,
  description: 'Colorful, touchable browser toys with Spud, a curious potato.',
};

// `tagline` is the short line under the name on the home page.
export const TOYS = [
  { path: '/key-garden/', name: 'Key Garden', group: 'music', tagline: 'Play 61 keys and grow flowers.', description: 'Play 61 keys with touch, a mouse or MIDI, and watch flowers grow from each note.' },
  { path: '/song-bloom/', name: 'Song Bloom', group: 'music', tagline: 'Turn a song into notes to play.', description: 'Pick a song, see its melody as notes, and play along on a piano. Your audio stays on your device.' },
  { path: '/jelly-choir/', name: 'Jelly Choir', group: 'music', tagline: 'Poke seven jellies and make a tune.', description: 'Poke seven jelly blobs, pick an instrument and compose your own tune.' },
  { path: '/marble-rain/', name: 'Marble Rain', group: 'play', tagline: 'Draw lines. Catch letters. Make words.', description: 'Draw lines for marbles to ring, then catch letter marbles in a basket and make words from them.' },
  { path: '/rungs/', name: 'Rungs', group: 'play', tagline: 'Change one letter to climb down.', description: 'Change one letter at a time to climb down a word ladder. Three levels, a hint and a daily puzzle.' },
  { path: '/math-copter/', name: 'Math Copter', group: 'play', tagline: 'Fly through number puzzles.', description: 'Fly a helicopter through fresh number, fraction and integer puzzles with voice, keys or touch.' },
  { path: '/pip-hops/', name: 'Pip Hops', group: 'play', tagline: 'Hop to the beat with Pip.', description: 'Help Pip hop across islands with your voice or buttons. Play with rhythm, listening and timing.' },
  { path: '/stillwing/', name: 'StillWing', group: 'play', tagline: 'Find the bird that stays still.', description: 'Find the one bird that stays still while the rest of the flock hops around.' },
  { path: '/gear-garden/', name: 'Gear Garden', group: 'play', tagline: 'Connect gears to open flowers.', description: 'Connect gears so that they turn, and open the flowers of a small garden.' },
  { path: '/paper-pond/', name: 'Paper Pond', group: 'calm', tagline: 'Make ripples. Boats ring lilies.', description: 'Calm the water, and watch paper boats ring the lilies.' },
  { path: '/yarn-planet/', name: 'Yarn Planet', group: 'calm', tagline: 'Spin and grow a crochet toy.', description: 'Swipe to spin, and watch a small crochet toy grow, stitch by stitch.' },
  { path: '/lantern-breath/', name: 'Lantern Breath', group: 'calm', tagline: 'Breathe with a glowing lantern.', description: 'Hold and release to breathe with a glowing lantern that floats in the night.' },
  { path: '/pocket-worlds/', name: 'Pocket Worlds', group: 'make', tagline: 'Build a 3D picture, layer by layer.', description: 'Put Spud in twelve scenes, then switch 3D styles, layers and camera angles to see what each one does.' },
];

export const PAGES = [HOME, ...TOYS];

export const titleOf = (page) => (page === HOME ? SITE.name : `${page.name} | ${SITE.name}`);
export const urlOf = (page) => `${SITE.url}${page.path}`;

// Finds a page from a URL path. The dev server and the build both work.
export const pageAt = (path) => {
  const clean = path.split(/[?#]/)[0].replace(/index\.html$/, '');
  return PAGES.find((page) => page.path === clean);
};
