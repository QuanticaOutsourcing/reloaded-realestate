import {
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@reloaded/db';
import type { FastifyReply } from 'fastify';

import { auth } from '../../common/auth/auth.config';
import { pendingSignupContext } from '../../common/auth/signup-context';
import { PrismaService } from '../../common/prisma/prisma.service';
import { StripeService } from '../../lib/stripe.service';
import type { CreateTenantInput } from './dto/create-tenant.dto';

export interface SignupResult {
  tenantId: string;
  slug: string;
}

@Injectable()
export class TenantsService {
  private readonly logger = new Logger(TenantsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly stripe: StripeService,
  ) {}

  /**
   * Create a Tenant + owner User in one shot. The Better Auth signUpEmail call
   * runs inside `pendingSignupContext.run()` so the user.create hook attaches
   * the freshly-created tenantId to the new User row. Set-Cookie headers from
   * Better Auth (autoSignIn session) are forwarded onto the Fastify reply so
   * the client lands on /app already authenticated.
   */
  async signup(input: CreateTenantInput, reply: FastifyReply): Promise<SignupResult> {
    await this.assertSlugAvailable(input.slug);

    const tenant = await this.prisma.tenant.create({
      data: {
        name: input.name,
        slug: input.slug,
        vertical: input.vertical,
      },
      select: { id: true, slug: true },
    });

    let signupResponse: Response | null = null;
    try {
      await pendingSignupContext.run(
        { tenantId: tenant.id, role: 'OWNER' },
        async () => {
          signupResponse = await auth.api.signUpEmail({
            body: {
              email: input.ownerEmail,
              password: input.ownerPassword,
              name: input.ownerName,
            },
            asResponse: true,
          });
        },
      );
    } catch (err) {
      // Roll back the tenant if Better Auth refused (eg duplicate email).
      await this.prisma.tenant.delete({ where: { id: tenant.id } }).catch(() => undefined);
      this.logger.warn({ err }, 'signup rollback: deleted tenant after Better Auth failure');
      throw err;
    }

    if (!signupResponse) {
      await this.prisma.tenant.delete({ where: { id: tenant.id } }).catch(() => undefined);
      throw new Error('Better Auth returned no response');
    }

    const response = signupResponse as Response;
    if (response.status >= 400) {
      const text = await response.text();
      await this.prisma.tenant.delete({ where: { id: tenant.id } }).catch(() => undefined);
      throw new ConflictException(
        text || `Better Auth signup failed (${response.status})`,
      );
    }

    const setCookieHeaders = collectSetCookies(response.headers);
    for (const cookie of setCookieHeaders) {
      void reply.header('set-cookie', cookie);
    }

    // Best-effort Stripe customer creation. Failure here doesn't fail signup;
    // we'll retry lazily when the first invoice item is needed.
    try {
      const customerId = await this.stripe.createCustomer({
        tenantId: tenant.id,
        name: input.name,
        email: input.ownerEmail,
      });
      await this.prisma.tenant.update({
        where: { id: tenant.id },
        data: { stripeCustomerId: customerId },
      });
    } catch (err) {
      this.logger.warn({ err, tenantId: tenant.id }, 'stripe customer create failed (non-fatal)');
    }

    return { tenantId: tenant.id, slug: tenant.slug };
  }

  async getCurrent(tenantId: string): Promise<{
    id: string;
    slug: string;
    name: string;
    vertical: 'REAL_ESTATE' | 'HOSPITALITY';
    status: string;
    brandConfig: Record<string, unknown>;
  }> {
    const tenant = await this.prisma.tenant.findUnique({
      where: { id: tenantId },
      select: {
        id: true,
        slug: true,
        name: true,
        vertical: true,
        status: true,
        brandConfig: true,
      },
    });
    if (!tenant) throw new NotFoundException('Tenant not found');
    return {
      ...tenant,
      brandConfig: (tenant.brandConfig as Record<string, unknown> | null) ?? {},
    };
  }

  async updateBranding(
    tenantId: string,
    branding: Record<string, unknown>,
  ): Promise<{ brandConfig: Record<string, unknown> }> {
    const updated = await this.prisma.tenant.update({
      where: { id: tenantId },
      data: { brandConfig: branding as Prisma.InputJsonValue },
      select: { brandConfig: true },
    });
    return { brandConfig: (updated.brandConfig as Record<string, unknown>) ?? {} };
  }

  async assertSlugAvailable(slug: string): Promise<void> {
    const existing = await this.prisma.tenant.findUnique({
      where: { slug },
      select: { id: true },
    });
    if (existing) throw new ConflictException(`Slug "${slug}" already taken`);
  }
}

function collectSetCookies(headers: Headers): string[] {
  // Headers#getSetCookie() is the modern API; fall back to manual collection
  // if the runtime doesn't expose it.
  const native = (headers as { getSetCookie?: () => string[] }).getSetCookie;
  if (typeof native === 'function') return native.call(headers);
  const cookies: string[] = [];
  headers.forEach((value, key) => {
    if (key.toLowerCase() === 'set-cookie') cookies.push(value);
  });
  return cookies;
}
