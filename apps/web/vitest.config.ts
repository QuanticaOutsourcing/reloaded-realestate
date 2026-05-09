import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    name: '@reloaded/web',
    environment: 'node',
    include: ['{lib,components}/**/*.test.{ts,tsx}'],
  },
});
