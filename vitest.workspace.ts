import { defineWorkspace } from 'vitest/config';

export default defineWorkspace([
  'packages/shared',
  'packages/viewer-sdk',
  'apps/api',
  'apps/web',
  'apps/viewer',
  'apps/worker',
]);
