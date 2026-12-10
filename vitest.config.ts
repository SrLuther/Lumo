import { defineConfig } from 'vitest/config';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export default defineConfig({
  test: {
    environment: 'node',
    include: [
      'tests/unit/**/*.test.ts',
      'tests/integration/**/*.test.ts',
    ],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html', 'lcov'],
      thresholds: {
        statements: 80,
        branches: 70,
        functions: 80,
        lines: 80,
      },
      exclude: [
        'node_modules/',
        'tests/',
        'scripts/',
        'docs/',
        'src/**/*.d.ts',
        'src/studio/webview/**',
        '*.config.*',
      ],
    },
    setupFiles: ['tests/setup.ts'],
    testTimeout: 30000,
    hookTimeout: 10000,
    pool: 'threads',
    poolOptions: {
      threads: {
        singleThread: false,
        maxThreads: 4,
      },
    },
    reporters: ['default', 'html'],
    outputFile: {
      html: './coverage/index.html',
    },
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