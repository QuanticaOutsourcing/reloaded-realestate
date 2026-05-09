import Link from 'next/link';

export interface FeatureItem {
  title: string;
  body: string;
}

export interface ScreenshotPlaceholder {
  caption: string;
}

interface VerticalLandingProps {
  badge: string;
  title: string;
  intro: string;
  primaryCta: string;
  features: FeatureItem[];
  workflow: Array<{ step: number; title: string; body: string }>;
  testimonialAuthor?: string;
  testimonialQuote?: string;
}

export function VerticalLanding(props: VerticalLandingProps): JSX.Element {
  return (
    <main className="flex-1">
      <section className="mx-auto max-w-5xl px-6 pt-16 pb-12">
        <span className="inline-block px-3 py-1 text-xs font-medium uppercase tracking-wider rounded-full bg-[var(--muted)]">
          {props.badge}
        </span>
        <h1 className="mt-5 text-4xl md:text-5xl font-semibold tracking-tight max-w-3xl">
          {props.title}
        </h1>
        <p className="mt-5 text-lg text-[var(--muted-foreground)] max-w-2xl">
          {props.intro}
        </p>
        <div className="mt-8 flex gap-3">
          <Link
            href="/signup"
            className="px-6 py-3 rounded-full bg-[var(--primary)] text-[var(--primary-foreground)] font-medium"
          >
            {props.primaryCta}
          </Link>
          <Link
            href="/prezzi"
            className="px-6 py-3 rounded-full border border-[var(--border)] font-medium"
          >
            Vedi i prezzi
          </Link>
        </div>
      </section>

      <section className="mx-auto max-w-5xl px-6 py-12">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-[var(--muted-foreground)]">
          Cosa ottieni
        </h2>
        <div className="mt-6 grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {props.features.map((f) => (
            <div key={f.title} className="border border-[var(--border)] rounded-lg p-5">
              <p className="font-semibold">{f.title}</p>
              <p className="mt-2 text-sm text-[var(--muted-foreground)]">{f.body}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-5xl px-6 py-12">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-[var(--muted-foreground)]">
          Come funziona
        </h2>
        <ol className="mt-6 space-y-4">
          {props.workflow.map((s) => (
            <li
              key={s.step}
              className="flex gap-4 border border-[var(--border)] rounded-lg p-5"
            >
              <span className="shrink-0 w-8 h-8 rounded-full bg-[var(--primary)] text-[var(--primary-foreground)] flex items-center justify-center text-sm font-semibold">
                {s.step}
              </span>
              <div>
                <p className="font-semibold">{s.title}</p>
                <p className="mt-1 text-sm text-[var(--muted-foreground)]">{s.body}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      {props.testimonialQuote && props.testimonialAuthor ? (
        <section className="mx-auto max-w-3xl px-6 py-16 text-center">
          <p className="text-2xl font-medium leading-relaxed">
            “{props.testimonialQuote}”
          </p>
          <p className="mt-4 text-sm text-[var(--muted-foreground)]">
            — {props.testimonialAuthor}
          </p>
        </section>
      ) : null}

      <section className="mx-auto max-w-5xl px-6 py-16 text-center">
        <h2 className="text-3xl font-semibold tracking-tight">Vuoi provarlo?</h2>
        <p className="mt-3 text-[var(--muted-foreground)]">
          Crea l&apos;account in 30 secondi. Paghi solo per i tour pubblicati.
        </p>
        <Link
          href="/signup"
          className="inline-flex mt-6 px-6 py-3 rounded-full bg-[var(--primary)] text-[var(--primary-foreground)] font-medium"
        >
          {props.primaryCta}
        </Link>
      </section>
    </main>
  );
}
