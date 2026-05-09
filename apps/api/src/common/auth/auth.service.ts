import { Injectable } from '@nestjs/common';
import type { FastifyRequest } from 'fastify';

import { auth } from './auth.config';
import { PrismaService } from '../prisma/prisma.service';
import type { TenantContext } from '../tenancy/tenant-context';

@Injectable()
export class AuthService {
  constructor(private readonly prisma: PrismaService) {}

  buildHeaders(req: FastifyRequest): Headers {
    const headers = new Headers();
    for (const [key, value] of Object.entries(req.headers)) {
      if (typeof value === 'string') headers.set(key, value);
      else if (Array.isArray(value)) headers.set(key, value.join(','));
    }
    return headers;
  }

  async resolveContext(req: FastifyRequest): Promise<TenantContext | null> {
    const session = await auth.api.getSession({
      headers: this.buildHeaders(req),
    });
    if (!session?.user?.id) return null;

    const user = await this.prisma.user.findUnique({
      where: { id: session.user.id },
      select: { id: true, tenantId: true, role: true },
    });
    if (!user) return null;

    return {
      userId: user.id,
      tenantId: user.tenantId,
      role: user.role,
    };
  }
}
