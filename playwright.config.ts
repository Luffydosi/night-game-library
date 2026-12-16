import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { chromium, defineConfig } from '@playwright/test';

const E2E_PORT = 8788;
const E2E_BASE_URL = `http://127.0.0.1:${E2E_PORT}`;
const E2E_PERSIST_DIR = '.wrangler/e2e-state';

function resolveChromiumExecutable(): string | undefined {
  try {
    const defaultPath = chromium.executablePath();
    if (defaultPath && fs.existsSync(defaultPath)) {
      return undefined;
    }
  } catch {
    // fallback to cached ms-playwright binary
  }

  const cacheRoot =
    process.env.PLAYWRIGHT_BROWSERS_PATH ||
    path.join(os.homedir(), 'Library', 'Caches', 'ms-playwright');

  if (!fs.existsSync(cacheRoot)) return undefined;

  const entries = fs
    .readdirSync(cacheRoot)
    .filter((d) => d.startsWith('chromium_headless_shell-'))
    .sort()
    .reverse();

  for (const dir of entries) {
    const candidates = [
      path.join(cacheRoot, dir, 'chrome-headless-shell-mac-arm64', 'chrome-headless-shell'),
      path.join(cacheRoot, dir, 'chrome-headless-shell-mac-x64', 'chrome-headless-shell'),
      path.join(cacheRoot, dir, 'chrome-headless-shell-linux', 'chrome-headless-shell'),
    ];
    for (const candidate of candidates) {
      if (fs.existsSync(candidate)) {
        return candidate;
      }
    }
  }

  return undefined;
}

const executablePath = resolveChromiumExecutable();

export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 120_000,
  expect: {
    timeout: 15_000,
  },
  reporter: [['list']],
  use: {
    baseURL: E2E_BASE_URL,
    headless: true,
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    launchOptions: executablePath ? { executablePath } : undefined,
  },
  projects: [
    {
      name: 'chromium',
      use: {
        browserName: 'chromium',
      },
    },
  ],
  webServer: {
    command: `rm -rf ${E2E_PERSIST_DIR} && pnpm exec wrangler d1 migrations apply ngl-db --local --persist-to ${E2E_PERSIST_DIR} --force && pnpm exec wrangler dev --local --persist-to ${E2E_PERSIST_DIR} --port ${E2E_PORT} --ip 127.0.0.1 --show-interactive-dev-session=false`,
    url: `${E2E_BASE_URL}/api/health`,
    reuseExistingServer: false,
    timeout: 60_000,
    stdout: 'pipe',
    stderr: 'pipe',
  },
});
