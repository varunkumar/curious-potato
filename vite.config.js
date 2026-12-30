import { resolve } from 'node:path';
import { defineConfig } from 'vite';
import { headPlugin } from './scripts/vite-head.js';

export default defineConfig({
  appType: 'mpa',
  plugins: [headPlugin()],
  build: {
    rolldownOptions: {
      input: {
        'key-garden': resolve(import.meta.dirname, 'key-garden/index.html'),
        'song-bloom': resolve(import.meta.dirname, 'song-bloom/index.html'),
        home: resolve(import.meta.dirname, 'index.html'),
        'jelly-choir': resolve(import.meta.dirname, 'jelly-choir/index.html'),
        'lantern-breath': resolve(import.meta.dirname, 'lantern-breath/index.html'),
        'marble-rain': resolve(import.meta.dirname, 'marble-rain/index.html'),
        'paper-pond': resolve(import.meta.dirname, 'paper-pond/index.html'),
        'yarn-planet': resolve(import.meta.dirname, 'yarn-planet/index.html'),
        rungs: resolve(import.meta.dirname, 'rungs/index.html'),
        'gear-garden': resolve(import.meta.dirname, 'gear-garden/index.html'),
        'math-copter': resolve(import.meta.dirname, 'math-copter/index.html'),
        'pip-hops': resolve(import.meta.dirname, 'pip-hops/index.html'),
        'stillwing': resolve(import.meta.dirname, 'stillwing/index.html'),
        'pocket-worlds': resolve(import.meta.dirname, 'pocket-worlds/index.html'),
      },
    },
  },
  test: { include: ['tests/unit/**/*.test.js'] },
});
