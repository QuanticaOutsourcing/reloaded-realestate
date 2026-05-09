import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    name: '@reloaded/worker',
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
});
