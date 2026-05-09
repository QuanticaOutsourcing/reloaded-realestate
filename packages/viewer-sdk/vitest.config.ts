import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    name: '@reloaded/viewer-sdk',
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
});
