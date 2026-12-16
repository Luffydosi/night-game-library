import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    projects: [
      {
        test: {
          name: 'cards',
          include: [
            'packages/content/**/*.test.ts',
            'packages/engines/**/questionBank*.test.ts',
            'tests/harness/cards*.test.ts',
          ],
        },
      },
      {
        test: {
          name: 'unit',
          include: [
            'packages/engines/**/*.test.ts',
            'packages/games/**/*.test.ts',
            'apps/web/**/*.test.ts',
            'tests/harness/unit*.test.ts',
          ],
          exclude: ['**/*.leaks.test.ts', '**/*.sim.test.ts', '**/node_modules/**'],
        },
      },
      {
        test: {
          name: 'leaks',
          include: ['**/*.leaks.test.ts', 'tests/harness/leaks*.test.ts'],
        },
      },
      {
        test: {
          name: 'sim',
          include: ['**/*.sim.test.ts', 'tests/harness/sim*.test.ts'],
        },
      },
      {
        test: {
          name: 'worker',
          include: ['apps/worker/**/*.test.ts'],
        },
      },
    ],
  },
});
