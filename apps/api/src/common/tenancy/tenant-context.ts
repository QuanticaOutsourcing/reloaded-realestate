import { AsyncLocalStorage } from 'node:async_hooks';

export interface TenantContext {
  tenantId: string;
  userId: string;
  role: 'OWNER' | 'ADMIN' | 'MEMBER' | 'CAPTURE';
}

export const tenantContext = new AsyncLocalStorage<TenantContext>();

export function getTenantContextOrThrow(): TenantContext {
  const ctx = tenantContext.getStore();
  if (!ctx) {
    throw new Error('Tenant context missing — request not authenticated');
  }
  return ctx;
}
