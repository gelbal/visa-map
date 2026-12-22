// ABOUTME: End-to-end tests against the production build, served under /visa-map/ as on GitHub Pages.
// ABOUTME: Uses the installed Chrome, at a desktop and a phone size.
import { defineConfig, devices } from '@playwright/test';

const origin = 'http://localhost:4317';

export default defineConfig({
  testDir: 'tests/e2e',
  forbidOnly: true,
  reporter: 'list',
  fullyParallel: true,
  // Half of the cores: enough to be quick, and other work on the machine keeps running.
  workers: '50%',
  use: { baseURL: `${origin}/visa-map/`, channel: 'chrome' },
  projects: [
    { name: 'desktop', use: { viewport: { width: 1440, height: 900 } } },
    { name: 'phone', use: { ...devices['Pixel 7'], channel: 'chrome', viewport: { width: 390, height: 844 } } },
  ],
  webServer: {
    command: 'npm run build && npm run preview -- --base /visa-map/ --port 4317 --strictPort',
    url: `${origin}/visa-map/`,
    reuseExistingServer: false,
  },
});
