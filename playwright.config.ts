import { defineConfig, devices } from '@playwright/test'

// Browser end-to-end tests. Files end in `.e2e.ts` so Vitest's default
// `*.test.*` / `*.spec.*` pattern never picks them up.
export default defineConfig({
  testDir: './e2e',
  testMatch: '**/*.e2e.ts',
  use: { baseURL: 'http://localhost:3000' },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    // npm ships with every Node install, so this starts the dev server even
    // where `pnpm` is not on PATH. It runs the package.json "dev" script.
    command: 'npm run dev',
    url: 'http://localhost:3000/code-challenge/feature-flag-form',
    reuseExistingServer: true,
    timeout: 120_000,
  },
})
