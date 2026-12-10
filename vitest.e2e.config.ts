import { defineConfig } from 'vitest/config';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export default defineConfig({
  test: {
    environment: 'node',
    include: ['tests/e2e/**/*.test.ts'],
    testTimeout: 120000,
    hookTimeout: 30000,
    pool: 'forks',
    poolOptions: {
      forks: {
        singleFork: true,
      },
    },
    reporters: ['default'],
    setupFiles: ['tests/setup-e2e.ts'],
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, 'src'),
      '@core': path.resolve(__dirname, 'src/core'),
      '@providers': path.resolve(__dirname, 'src/providers'),
      '@orchestrator': path.resolve(__dirname, 'src/orchestrator'),
      '@workers': path.resolve(__dirname, 'src/workers'),
      '@guardian': path.resolve(__dirname, 'src/guardian'),
      '@memory': path.resolve(__dirname, 'src/memory'),
      '@studio': path.resolve(__dirname, 'src/studio'),
      '@changelog': path.resolve(__dirname, 'src/changelog'),
      '@release': path.resolve(__dirname, 'src/release'),
      '@shared': path.resolve(__dirname, 'src/shared'),
    },
  },
});