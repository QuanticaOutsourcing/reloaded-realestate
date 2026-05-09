import 'server-only';
import { betterAuth } from 'better-auth';
import { prismaAdapter } from 'better-auth/adapters/prisma';
import { prisma } from '@reloaded/db';

const trustedOrigins = [
  process.env.NEXT_PUBLIC_APP_URL,
  process.env.NEXT_PUBLIC_VIEWER_URL,
  process.env.NEXT_PUBLIC_API_URL,
].filter((origin): origin is string => Boolean(origin));

/**
 * Server-side Better Auth instance for the dashboard.
 * Shares Prisma + secret with apps/api so cookies/sessions are interchangeable.
 */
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
  session: {
    expiresIn: 60 * 60 * 24 * 30,
    updateAge: 60 * 60 * 24,
  },
  trustedOrigins,
  advanced: {
    cookiePrefix: 'reloaded',
    useSecureCookies: process.env.NODE_ENV === 'production',
  },
});
