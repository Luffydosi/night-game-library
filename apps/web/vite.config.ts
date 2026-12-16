import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '../..');

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@ngl/engines': path.resolve(rootDir, 'packages/engines/src/index.ts'),
      '@ngl/games/registry': path.resolve(rootDir, 'packages/games/src/registry.ts'),
      '@ngl/games/views': path.resolve(rootDir, 'packages/games/src/views.ts'),
      '@ngl/games/rulesSummary': path.resolve(rootDir, 'packages/games/src/rulesSummary.ts'),
      '@ngl/games/shared/sfx': path.resolve(rootDir, 'packages/games/src/shared/sfx.ts'),
      '@ngl/games': path.resolve(rootDir, 'packages/games/src/index.ts'),
      '@ngl/content/utils': path.resolve(rootDir, 'packages/content/src/utils.ts'),
      '@ngl/content': path.resolve(rootDir, 'packages/content/src/index.ts'),
    },
  },
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:8787',
        changeOrigin: true,
      },
      '/ws': {
        target: 'ws://127.0.0.1:8787',
        ws: true,
        changeOrigin: true,
      },
    },
  },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    sourcemap: false,
  },
});
