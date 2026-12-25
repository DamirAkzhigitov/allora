import { fileURLToPath } from 'node:url'
import { defineConfig, devices } from '@playwright/test'
import { APP_URL, STUB_URL } from './e2e/addresses.ts'

const app = new URL(APP_URL)

const env = {
  // Where local Workers find each other. Not the registry `pnpm run dev` uses.
  CLOUDFLARE_DEV_REGISTRY_PATH: fileURLToPath(
    new URL('./node_modules/.tmp/e2e-dev-registry', import.meta.url)
  ),
  // Built into the browser code. Wins over a local .env file.
  VITE_API_URL: STUB_URL,
  // Miniflare otherwise downloads sample request data from Cloudflare
  CLOUDFLARE_CF_FETCH_ENABLED: 'false'
}

const gracefulShutdown = { signal: 'SIGTERM', timeout: 5000 } as const

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: 0,
  reporter: process.env.CI
    ? [['github'], ['list'], ['html', { open: 'never' }]]
    : [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: APP_URL,
    trace: 'retain-on-failure'
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: [
    {
      name: 'stub',
      command: 'node e2e/stub/server.ts',
      url: `${STUB_URL}/api/health/`,
      env,
      gracefulShutdown
    },
    {
      name: 'app',
      command: `pnpm exec vite build --mode development && pnpm exec vite preview --mode development --host ${app.hostname} --port ${app.port} --strictPort`,
      url: APP_URL,
      timeout: 120_000,
      env,
      gracefulShutdown
    }
  ]
})
