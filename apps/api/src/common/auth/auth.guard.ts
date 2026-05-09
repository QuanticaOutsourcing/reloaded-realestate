import {
  type CanActivate,
  type ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { FastifyRequest } from 'fastify';

import { AuthService } from './auth.service';
import { IS_PUBLIC_KEY } from './public.decorator';
import type { TenantContext } from '../tenancy/tenant-context';

interface AuthenticatedRequest extends FastifyRequest {
  authContext?: TenantContext;
}

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private readonly auth: AuthService,
    private readonly reflector: Reflector,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) return true;

    const req = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const ctx = await this.auth.resolveContext(req);
    if (!ctx) throw new UnauthorizedException('Not authenticated');

    req.authContext = ctx;
    return true;
  }
}
