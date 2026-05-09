import Link from 'next/link';
import type { Vertical } from '@reloaded/shared';

import { MarketingFooter, MarketingHeader } from '@/components/marketing/MarketingHeader';
import { publicFetch } from '@/lib/public-api';
import { PricingCalculator } from './PricingCalculator';

interface PublicTier {
  tier: string;
  label: string;
  maxSizeM2: number | null;
  priceCents: number;
  currency: string;
}

interface PublicTiersResponse {
  vertical: Vertical;
  tiers: PublicTier[];
}

export const revalidate = 600;

export default async function PricingPage(): Promise<JSX.Element> {
  const [realEstate, hospitality] = await Promise.all([
    publicFetch<PublicTiersResponse>('/api/v1/public/pricing/REAL_ESTATE'),
    publicFetch<PublicTiersResponse>('/api/v1/public/pricing/HOSPITALITY'),
  ]);

  return (
    <div className="min-h-screen flex flex-col">
      <MarketingHeader />
      <main className="flex-1">
        <section className="mx-auto max-w-4xl px-6 py-16">
          <h1 className="text-4xl md:text-5xl font-semibold tracking-tight">Prezzi</h1>
          <p className="mt-4 text-lg text-[var(--muted-foreground)] max-w-2xl">
            Paghi solo per i tour che pubblichi. Niente abbonamenti, niente vincoli.
            Il prezzo dipende dalla metratura.
          </p>
        </section>

        <section className="mx-auto max-w-4xl px-6 pb-12">
          <PricingCalculator
            realEstateTiers={realEstate.tiers}
            hospitalityTiers={hospitality.tiers}
          />
        </section>

        <section className="mx-auto max-w-4xl px-6 pb-16 grid md:grid-cols-2 gap-8">
          <PricingTable
            title="Real estate"
            description="Una tantum per tour, hosting compreso."
            tiers={realEstate.tiers}
          />
          <PricingTable
            title="Hospitality (B&B, vacation rentals)"
            description="Stesso modello, hosting esteso a multi-anno."
            tiers={hospitality.tiers}
          />
        </section>

        <section className="mx-auto max-w-4xl px-6 pb-24 text-center">
          <h2 className="text-2xl font-semibold">Pronto a iniziare?</h2>
          <p className="mt-2 text-[var(--muted-foreground)]">
            Crea l&apos;account gratis. Paghi solo quando un tour passa allo stato
            “Pronto”.
          </p>
          <Link
            href="/signup"
            className="inline-flex mt-6 px-6 py-3 rounded-full bg-[var(--primary)] text-[var(--primary-foreground)] font-medium"
          >
            Crea account
          </Link>
        </section>
      </main>
      <MarketingFooter />
    </div>
  );
}

function PricingTable({
  title,
  description,
  tiers,
}: {
  title: string;
  description: string;
  tiers: PublicTier[];
}): JSX.Element {
  return (
    <div className="border border-[var(--border)] rounded-lg overflow-hidden">
      <div className="px-5 py-4 border-b border-[var(--border)]">
        <h3 className="font-semibold">{title}</h3>
        <p className="text-xs text-[var(--muted-foreground)] mt-1">{description}</p>
      </div>
      <ul className="divide-y divide-[var(--border)] text-sm">
        {tiers.map((t) => (
          <li key={t.tier} className="px-5 py-3 flex items-center justify-between">
            <div>
              <p className="font-medium">{t.label}</p>
              <p className="text-xs text-[var(--muted-foreground)]">
                {t.maxSizeM2 == null ? 'oltre 250 m²' : `fino a ${t.maxSizeM2} m²`}
              </p>
            </div>
            <span className="font-semibold tabular-nums">
              €{Math.round(t.priceCents / 100)}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
