import Link from 'next/link';
import type { ReactNode } from 'react';

import { requireSession } from '@/lib/session';
import { SignOutButton } from '@/components/auth/SignOutButton';

export default async function AppLayout({
  children,
}: {
  children: ReactNode;
}): Promise<JSX.Element> {
  const { user } = await requireSession();

  return (
    <div className="min-h-screen flex flex-col">
      <header className="border-b border-[var(--border)] bg-white">
        <div className="mx-auto max-w-6xl px-6 h-14 flex items-center justify-between">
          <div className="flex items-center gap-6">
            <Link href="/app" className="font-semibold tracking-tight">
              Reloaded
            </Link>
            <nav className="flex items-center gap-4 text-sm">
              <Link href="/app" className="hover:underline">
                Dashboard
              </Link>
              <Link href="/app/properties" className="hover:underline">
                Immobili
              </Link>
              <Link href="/app/billing" className="hover:underline">
                Fatture
              </Link>
              <Link href="/app/settings" className="hover:underline">
                Impostazioni
              </Link>
            </nav>
          </div>
          <div className="flex items-center gap-3 text-sm">
            <span className="text-[var(--muted-foreground)]">{user.email}</span>
            <SignOutButton />
          </div>
        </div>
      </header>
      <main className="flex-1">
        <div className="mx-auto max-w-6xl px-6 py-8">{children}</div>
      </main>
    </div>
  );
}
