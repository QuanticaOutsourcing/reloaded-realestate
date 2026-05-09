import Link from 'next/link';

import { SignupForm } from './SignupForm';

export default function SignupPage(): JSX.Element {
  return (
    <main className="min-h-screen flex items-center justify-center px-6 py-12">
      <div className="w-full max-w-md space-y-6">
        <div>
          <Link href="/" className="text-sm text-[var(--muted-foreground)]">
            ← Torna alla home
          </Link>
          <h1 className="mt-4 text-2xl font-semibold tracking-tight">
            Registra la tua agenzia
          </h1>
          <p className="mt-1 text-sm text-[var(--muted-foreground)]">
            Crea l&apos;account amministratore. Potrai invitare altri membri dopo.
          </p>
        </div>
        <SignupForm />
        <p className="text-sm text-[var(--muted-foreground)]">
          Hai già un account?{' '}
          <Link href="/login" className="underline">
            Accedi
          </Link>
        </p>
      </div>
    </main>
  );
}
