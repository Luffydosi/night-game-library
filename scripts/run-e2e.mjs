import { readdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';

const e2eDir = join(process.cwd(), 'tests/e2e');
const stateDir = join(process.cwd(), '.wrangler/e2e-state');

const specs = readdirSync(e2eDir)
  .filter((f) => f.endsWith('.spec.ts'))
  .sort()
  .map((f) => `tests/e2e/${f}`);

const extraArgs = process.argv.slice(2);
const targets = extraArgs.length > 0 ? extraArgs : specs;

for (const spec of targets) {
  console.log(`\n=== E2E Isolated Run: ${spec} ===`);
  rmSync(stateDir, { recursive: true, force: true });
  const res = spawnSync('pnpm', ['exec', 'playwright', 'test', spec], {
    stdio: 'inherit',
    env: process.env,
  });
  if (res.status !== 0) {
    process.exit(res.status ?? 1);
  }
}
