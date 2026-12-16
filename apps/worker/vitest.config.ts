import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  cloudflareTest,
  readD1Migrations,
} from '@cloudflare/vitest-pool-workers';
import { defineConfig } from 'vitest/config';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const migrationsPath = path.resolve(__dirname, '../../migrations');
const wranglerConfigPath = path.resolve(__dirname, '../../wrangler.toml');

export default defineConfig(async () => {
  const migrations = await readD1Migrations(migrationsPath);

  return {
    plugins: [
      cloudflareTest({
        main: path.resolve(__dirname, 'src/index.ts'),
        wrangler: {
          configPath: wranglerConfigPath,
        },
        miniflare: {
          compatibilityDate: '2026-08-22',
          compatibilityFlags: ['nodejs_compat'],
          durableObjects: {
            ROOM: {
              className: 'RoomDO',
              useSQLite: true,
            },
          },
          bindings: {
            TEST_MIGRATIONS: migrations,
          },
        },
      }),
    ],
    test: {
      name: 'worker',
      include: ['src/**/*.test.ts'],
      setupFiles: [path.resolve(__dirname, 'src/test-setup.ts')],
    },
  };
});
