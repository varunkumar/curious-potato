import { once } from 'node:events';
import { createServer } from 'node:net';
import { defineConfig, devices } from '@playwright/test';

// Workers load this file again. Give them the same ports as the test runner.
const host = '127.0.0.1';
if (!process.env.POTATO_TEST_PORTS) {
  const servers = [createServer(), createServer()];
  try {
    for (const server of servers) {
      server.listen(0, host);
      await once(server, 'listening');
    }
    process.env.POTATO_TEST_PORTS = servers.map(server => server.address().port).join(',');
  } finally {
    for (const server of servers) server.close();
  }
}
const [port, inspector] = process.env.POTATO_TEST_PORTS.split(',').map(Number);
const baseURL = `http://${host}:${port}`;

export default defineConfig({
  testDir: 'tests/e2e',
  use: { baseURL },
  webServer: {
    command: `npm run build && npx wrangler dev --ip ${host} --port ${port} --inspector-port ${inspector}`,
    url: baseURL,
    timeout: 60000,
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
    { name: 'phone', use: { ...devices['iPhone 13'] } },
  ],
});
