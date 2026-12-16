import { applyD1Migrations, env } from 'cloudflare:test';
import { beforeAll } from 'vitest';

beforeAll(async () => {
  if (env.TEST_MIGRATIONS && env.TEST_MIGRATIONS.length > 0) {
    await applyD1Migrations(env.DB, env.TEST_MIGRATIONS);
  }
});
