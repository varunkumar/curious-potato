import { resolve } from 'node:path';
import { defineConfig } from 'vite';

export default defineConfig({
  appType: 'mpa',
  build: {
    rolldownOptions: {
      input: {
        main: resolve(import.meta.dirname, 'index.html'),
        'jelly-choir': resolve(import.meta.dirname, 'jelly-choir/index.html'),
      },
    },
  },
  test: { include: ['tests/unit/**/*.test.js'] },
});
