import { AsyncLocalStorage } from 'node:async_hooks';

export interface PendingSignupContext {
  tenantId: string;
  role: 'OWNER' | 'ADMIN' | 'MEMBER' | 'CAPTURE';
}

/**
 * Carries the pending tenantId/role from the tenants signup endpoint into the
 * Better Auth `databaseHooks.user.create.before` callback, so the new User
 * record gets attached to the right Tenant.
 */
export const pendingSignupContext = new AsyncLocalStorage<PendingSignupContext>();
