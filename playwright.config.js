import { defineConfig } from '@playwright/test';

const baseURL = 'http://127.0.0.1:5293';
export default defineConfig({
  testDir: './tests',
  workers: 3,
  fullyParallel: true,
  expect: { timeout: 3000 },
  use: { baseURL, reducedMotion: 'reduce' },
  projects: ['chromium', 'webkit'].map((browserName) => ({
    name: browserName,
    use: { browserName },
  })),
  webServer: {
    command: 'npm run dev -- --host 127.0.0.1 --strictPort --port 5293',
    url: baseURL,
    env: {
      VITE_SUPABASE_URL: 'https://qa.invalid',
      VITE_SUPABASE_ANON_KEY: 'local-test-only',
    },
  },
});
