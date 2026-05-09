import { ExecutionContext, createParamDecorator } from '@nestjs/common';
import type { FastifyRequest } from 'fastify';

import type { TenantContext } from '../tenancy/tenant-context';

interface AuthenticatedRequest extends FastifyRequest {
  authContext?: TenantContext;
}

export const CurrentUser = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): TenantContext => {
    const req = ctx.switchToHttp().getRequest<AuthenticatedRequest>();
    if (!req.authContext) {
      throw new Error('CurrentUser used on non-authenticated route');
    }
    return req.authContext;
  },
);
