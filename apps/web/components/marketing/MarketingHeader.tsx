import Link from 'next/link';

export function MarketingHeader(): JSX.Element {
  return (
    <header className="border-b border-[var(--border)]">
      <div className="mx-auto max-w-6xl px-6 py-4 flex items-center justify-between">
        <Link href="/" className="font-semibold tracking-tight">
          Reloaded
        </Link>
        <nav className="flex items-center gap-6 text-sm">
          <Link href="/per-agenzie" className="hover:underline">
            Per agenzie
          </Link>
          <Link href="/per-bnb" className="hover:underline">
            Per B&amp;B
          </Link>
          <Link href="/prezzi" className="hover:underline">
            Prezzi
          </Link>
          <Link href="/login" className="hover:underline">
            Accedi
          </Link>
          <Link
            href="/signup"
            className="px-4 py-2 rounded-full bg-[var(--primary)] text-[var(--primary-foreground)]"
          >
            Inizia gratis
          </Link>
        </nav>
      </div>
    </header>
  );
}

export function MarketingFooter(): JSX.Element {
  return (
    <footer className="border-t border-[var(--border)] mt-24">
      <div className="mx-auto max-w-6xl px-6 py-10 grid sm:grid-cols-3 gap-8 text-sm">
        <div>
          <p className="font-semibold">Reloaded</p>
          <p className="mt-1 text-[var(--muted-foreground)]">
            Tour 3D fotorealistici da smartphone, per agenzie immobiliari e B&amp;B.
          </p>
        </div>
        <div>
          <p className="font-semibold">Prodotto</p>
          <ul className="mt-2 space-y-1 text-[var(--muted-foreground)]">
            <li>
              <Link href="/per-agenzie" className="hover:underline">
                Per agenzie
              </Link>
            </li>
            <li>
              <Link href="/per-bnb" className="hover:underline">
                Per B&amp;B
              </Link>
            </li>
            <li>
              <Link href="/prezzi" className="hover:underline">
                Prezzi
              </Link>
            </li>
            <li>
              <Link href="/capture-guide" className="hover:underline">
                Guida cattura
              </Link>
            </li>
          </ul>
        </div>
        <div>
          <p className="font-semibold">Account</p>
          <ul className="mt-2 space-y-1 text-[var(--muted-foreground)]">
            <li>
              <Link href="/login" className="hover:underline">
                Accedi
              </Link>
            </li>
            <li>
              <Link href="/signup" className="hover:underline">
                Crea account
              </Link>
            </li>
          </ul>
        </div>
      </div>
    </footer>
  );
}
