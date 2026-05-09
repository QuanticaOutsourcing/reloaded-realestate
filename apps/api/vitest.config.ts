import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    name: '@reloaded/api',
    environment: 'node',
    include: ['src/**/*.test.ts'],
    setupFiles: [],
  },
  resolve: {
    alias: {},
  },
});
