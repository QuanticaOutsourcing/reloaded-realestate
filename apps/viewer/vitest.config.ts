import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    name: '@reloaded/viewer',
    environment: 'node',
    include: ['{lib,components}/**/*.test.{ts,tsx}'],
  },
});
