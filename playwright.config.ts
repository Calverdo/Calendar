import { defineConfig, devices } from '@playwright/test'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { API_PORT, API_URL, APP_PORT, APP_URL } from './e2e/env.ts'

process.env.E2E_DATA_DIR ??= mkdtempSync(join(tmpdir(), 'calendar-e2e-'))
const dataDir = process.env.E2E_DATA_DIR
const backendDir = resolve(process.env.E2E_BACKEND_DIR ?? '../TestBE')
const appDir = join(dataDir, 'app')
const VIEWPORT = { width: 1300, height: 900 }
const OTHER_ENGINE = { grep: /@engines/, timeout: 60_000 }

export default defineConfig({
  testDir: 'e2e',
  testMatch: '**/*.spec.ts',
  timeout: 30_000,
  expect: { timeout: 7_000 },
  workers: process.env.CI ? 1 : 2,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? 'github' : 'list',
  use: {
    baseURL: APP_URL,
    locale: 'de-DE',
    timezoneId: 'Europe/Berlin',
    viewport: VIEWPORT,
    trace: 'retain-on-failure',
    serviceWorkers: 'block',
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'], viewport: VIEWPORT } },
    { name: 'firefox', use: { ...devices['Desktop Firefox'], viewport: VIEWPORT }, ...OTHER_ENGINE },
    { name: 'webkit', use: { ...devices['Desktop Safari'], viewport: VIEWPORT }, ...OTHER_ENGINE },
  ],
  webServer: [
    {
      command: 'npx tsx src/server.ts',
      cwd: backendDir,
      url: `${API_URL}/dev/mails`,
      reuseExistingServer: false,
      env: {
        PORT: String(API_PORT),
        APP_URL,
        DATA_FILE: join(dataDir, 'data.json'),
        ATTACHMENTS_DIR: join(dataDir, 'attachments'),
        TENANT_CONFIG_FILE: join(dataDir, 'tenant-config.json'),
        CREDENTIAL_KEY_FILE: join(dataDir, 'credential.key'),
        ALLOW_PRIVATE_NETWORK_FETCH: 'true',
        DEV_ROUTES: 'true',
        DEV_OAUTH: 'true',
        GOOGLE_CLIENT_ID: 'e2e-google',
        GOOGLE_CLIENT_SECRET: 'e2e-google-secret',
        GOOGLE_AUTHORIZE_URL: `${API_URL}/dev/oauth/authorize`,
        GOOGLE_TOKEN_URL: `${API_URL}/dev/oauth/token`,
        GOOGLE_REVOKE_URL: `${API_URL}/dev/oauth/revoke`,
        GOOGLE_CALENDAR_API_URL: `${API_URL}/dev/oauth/google`,
        GOOGLE_CALDAV_URL: `${API_URL}/dav/calendars/{id}/`,
        GOOGLE_MEET_API_URL: `${API_URL}/dev/oauth/meet`,
        MICROSOFT_CLIENT_ID: 'e2e-microsoft',
        MICROSOFT_CLIENT_SECRET: 'e2e-microsoft-secret',
        MICROSOFT_AUTHORITY: `${API_URL}/dev/oauth`,
        MICROSOFT_GRAPH_URL: `${API_URL}/dev/oauth/graph`,
        REGISTRATIONS_PER_HOUR: '100000',
        MAILS_PER_DAY: '100000',
        PROVIDER_NAME: 'Calverdo',
        PROVIDER_IMPRINT_URL: 'https://calverdo.example/imprint',
        PROVIDER_PRIVACY_URL: 'https://calverdo.example/privacy',
        PROVIDER_ABOUT_URL: 'https://calverdo.example/about',
        PROVIDER_LOGO_FILE: resolve('public/icons/icon.svg'),
        TZ: 'UTC',
      },
    },
    {
      command: `npx vite build --outDir "${appDir}" --emptyOutDir --logLevel warn && npx vite preview --outDir "${appDir}" --port ${APP_PORT} --strictPort`,
      timeout: 120_000,
      url: APP_URL,
      reuseExistingServer: false,
      env: {
        API_PROXY_TARGET: `http://localhost:${API_PORT}`,
        VITE_FEATURE_AUTH: 'true',
        VITE_FEATURE_TIPS: 'false',
        E2E_HARNESS: 'true',
      },
      stderr: process.env.E2E_DEBUG ? 'pipe' : 'ignore',
    },
  ],
})
