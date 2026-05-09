import 'server-only';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';

import { auth } from './auth';

export interface CurrentUser {
  id: string;
  email: string;
  name: string | null;
  tenantId: string | null;
  role: string | null;
}

export async function getSession(): Promise<{
  user: CurrentUser;
} | null> {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user?.id) return null;
  const u = session.user as unknown as CurrentUser & { id: string; email: string };
  return {
    user: {
      id: u.id,
      email: u.email,
      name: u.name ?? null,
      tenantId: u.tenantId ?? null,
      role: u.role ?? null,
    },
  };
}

export async function requireSession(): Promise<{ user: CurrentUser }> {
  const session = await getSession();
  if (!session) redirect('/login');
  return session;
}
