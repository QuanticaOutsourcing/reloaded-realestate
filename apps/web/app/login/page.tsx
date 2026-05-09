import Link from 'next/link';

import { LoginForm } from './LoginForm';

export default function LoginPage(): JSX.Element {
  return (
    <main className="min-h-screen flex items-center justify-center px-6 py-12">
      <div className="w-full max-w-sm space-y-6">
        <div>
          <Link href="/" className="text-sm text-[var(--muted-foreground)]">
            ← Torna alla home
          </Link>
          <h1 className="mt-4 text-2xl font-semibold tracking-tight">Accedi</h1>
        </div>
        <LoginForm />
        <p className="text-sm text-[var(--muted-foreground)]">
          Non hai un account?{' '}
          <Link href="/signup" className="underline">
            Registra la tua agenzia
          </Link>
        </p>
      </div>
    </main>
  );
}
