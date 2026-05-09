import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    name: '@reloaded/shared',
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
});
