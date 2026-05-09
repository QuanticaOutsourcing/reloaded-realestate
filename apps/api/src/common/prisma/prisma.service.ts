import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { PrismaClient, Prisma } from '@reloaded/db';

import { tenantContext } from '../tenancy/tenant-context';

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(PrismaService.name);

  constructor() {
    super({
      log:
        process.env.NODE_ENV === 'development'
          ? ['query', 'error', 'warn']
          : ['error'],
    });
  }

  async onModuleInit(): Promise<void> {
    await this.$connect();
  }

  async onModuleDestroy(): Promise<void> {
    await this.$disconnect();
  }

  /**
   * Run a callback inside a transaction with the Postgres session variable
   * `app.current_tenant_id` set, so RLS policies enforce tenant isolation.
   * Use this for any read/write that should be tenant-scoped.
   */
  async withTenant<T>(
    tenantId: string,
    fn: (tx: Prisma.TransactionClient) => Promise<T>,
  ): Promise<T> {
    if (!isUuid(tenantId)) {
      throw new Error(`Invalid tenantId: ${tenantId}`);
    }
    return this.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT set_config('app.current_tenant_id', ${tenantId}, true)`;
      return fn(tx);
    });
  }

  /**
   * Read tenantId from AsyncLocalStorage (set by TenancyInterceptor) and run
   * the callback inside a tenant-scoped transaction. Throws if no tenant in
   * context — call only from request handlers behind AuthGuard.
   */
  async withCurrentTenant<T>(
    fn: (tx: Prisma.TransactionClient) => Promise<T>,
  ): Promise<T> {
    const ctx = tenantContext.getStore();
    if (!ctx?.tenantId) {
      throw new Error('No tenant in async context — guard or interceptor missing');
    }
    return this.withTenant(ctx.tenantId, fn);
  }
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
function isUuid(value: string): boolean {
  return UUID_RE.test(value);
}
