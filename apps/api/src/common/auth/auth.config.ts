import { betterAuth } from 'better-auth';
import { prismaAdapter } from 'better-auth/adapters/prisma';
import { prisma } from '@reloaded/db';

import { pendingSignupContext } from './signup-context';

const trustedOrigins = [
  process.env.NEXT_PUBLIC_APP_URL,
  process.env.NEXT_PUBLIC_VIEWER_URL,
  process.env.NEXT_PUBLIC_API_URL,
].filter((origin): origin is string => Boolean(origin));

export const auth = betterAuth({
  appName: 'Reloaded',
  baseURL: process.env.BETTER_AUTH_URL ?? 'http://localhost:3000',
  secret: process.env.BETTER_AUTH_SECRET ?? 'change-me',
  database: prismaAdapter(prisma, { provider: 'postgresql' }),
  emailAndPassword: {
    enabled: true,
    autoSignIn: true,
    minPasswordLength: 8,
  },
  user: {
    additionalFields: {
      tenantId: { type: 'string', required: true, input: false },
      role: { type: 'string', required: false, input: false },
    },
  },
  databaseHooks: {
    user: {
      create: {
        before: async (user) => {
          const ctx = pendingSignupContext.getStore();
          if (!ctx) {
            throw new Error(
              'Refusing to create User outside a tenant signup context — ' +
                'standalone Better Auth signup is disabled.',
            );
          }
          return {
            data: {
              ...user,
              tenantId: ctx.tenantId,
              role: ctx.role,
            },
          };
        },
      },
    },
  },
  session: {
    expiresIn: 60 * 60 * 24 * 30,
    updateAge: 60 * 60 * 24,
    cookieCache: {
      enabled: true,
      maxAge: 60 * 5,
    },
  },
  trustedOrigins,
  advanced: {
    cookiePrefix: 'reloaded',
    useSecureCookies: process.env.NODE_ENV === 'production',
  },
});

export type Auth = typeof auth;
