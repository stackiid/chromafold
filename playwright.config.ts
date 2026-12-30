import { defineConfig } from '@playwright/test'
import { basePath } from './config/basePath'

const base = basePath(process.env.SMOKE_BASE_PATH ?? '/chromafold/')
const url = new URL(base, 'http://127.0.0.1:4177').href
const binary = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH

export default defineConfig({
  testDir: './tests/e2e',
  reporter: 'list',
  workers: 1,
  forbidOnly: Boolean(process.env.CI),
  use: {
    baseURL: url,
    browserName: 'chromium',
    reducedMotion: 'reduce',
    colorScheme: 'light',
    launchOptions: binary ? { executablePath: binary } : {},
    trace: 'retain-on-failure',
  },
  projects: [
    { name: 'desktop', use: { viewport: { width: 1440, height: 900 } } },
    {
      name: 'tablet',
      use: { viewport: { width: 768, height: 1024 }, isMobile: true, hasTouch: true },
    },
    {
      name: 'phone',
      use: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true },
    },
  ],
  webServer: {
    command:
      'vite build --outDir .smoke-dist && vite preview --outDir .smoke-dist --host 127.0.0.1 --port 4177 --strictPort',
    env: { VITE_BASE_PATH: base },
    url,
    reuseExistingServer: false,
  },
})
