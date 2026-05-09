import Link from 'next/link';

export default function HomePage(): JSX.Element {
  return (
    <main className="min-h-screen">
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

      <section className="mx-auto max-w-6xl px-6 py-20">
        <h1 className="text-4xl md:text-6xl font-semibold tracking-tight max-w-3xl">
          Tour 3D fotorealistici dal tuo smartphone.
        </h1>
        <p className="mt-6 text-lg text-[var(--muted-foreground)] max-w-2xl">
          Cattura un video con il telefono, lo trasformiamo in un tour 3D
          interattivo che convince a colpo d&apos;occhio. Per agenzie immobiliari,
          B&amp;B e vacation rentals.
        </p>
        <div className="mt-8 flex gap-3">
          <Link
            href="/signup"
            className="px-6 py-3 rounded-full bg-[var(--primary)] text-[var(--primary-foreground)] font-medium"
          >
            Crea il primo tour
          </Link>
          <Link
            href="/prezzi"
            className="px-6 py-3 rounded-full border border-[var(--border)] font-medium"
          >
            Vedi i prezzi
          </Link>
        </div>
      </section>
    </main>
  );
}
