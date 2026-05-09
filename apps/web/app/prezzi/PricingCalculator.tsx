'use client';

import { useMemo, useState } from 'react';

interface PublicTier {
  tier: string;
  label: string;
  maxSizeM2: number | null;
  priceCents: number;
}

interface PricingCalculatorProps {
  realEstateTiers: PublicTier[];
  hospitalityTiers: PublicTier[];
}

type Vertical = 'REAL_ESTATE' | 'HOSPITALITY';

export function PricingCalculator({
  realEstateTiers,
  hospitalityTiers,
}: PricingCalculatorProps): JSX.Element {
  const [vertical, setVertical] = useState<Vertical>('REAL_ESTATE');
  const [sizeM2, setSizeM2] = useState<number>(120);

  const tiers = vertical === 'REAL_ESTATE' ? realEstateTiers : hospitalityTiers;
  const matched = useMemo(() => matchTier(tiers, sizeM2), [tiers, sizeM2]);

  return (
    <div className="border border-[var(--border)] rounded-lg p-6 bg-[var(--muted)]">
      <h2 className="text-lg font-semibold">Calcola il prezzo del tuo tour</h2>
      <p className="text-sm text-[var(--muted-foreground)] mt-1">
        Inserisci i metri quadri dell&apos;immobile.
      </p>

      <div className="mt-5 flex flex-col sm:flex-row gap-3">
        <div className="inline-flex rounded-md border border-[var(--border)] bg-white overflow-hidden">
          <button
            type="button"
            onClick={() => setVertical('REAL_ESTATE')}
            className={`px-4 py-2 text-sm ${
              vertical === 'REAL_ESTATE'
                ? 'bg-[var(--primary)] text-[var(--primary-foreground)]'
                : ''
            }`}
          >
            Real estate
          </button>
          <button
            type="button"
            onClick={() => setVertical('HOSPITALITY')}
            className={`px-4 py-2 text-sm border-l border-[var(--border)] ${
              vertical === 'HOSPITALITY'
                ? 'bg-[var(--primary)] text-[var(--primary-foreground)]'
                : ''
            }`}
          >
            Hospitality
          </button>
        </div>
        <div className="flex items-center gap-2 flex-1 bg-white border border-[var(--border)] rounded-md px-3 py-2">
          <input
            type="range"
            min={20}
            max={500}
            step={5}
            value={sizeM2}
            onChange={(e) => setSizeM2(Number(e.target.value))}
            className="flex-1"
          />
          <input
            type="number"
            min={1}
            max={10000}
            value={sizeM2}
            onChange={(e) => setSizeM2(Math.max(1, Number(e.target.value) || 0))}
            className="w-20 text-right tabular-nums outline-none"
          />
          <span className="text-sm text-[var(--muted-foreground)]">m²</span>
        </div>
      </div>

      {matched ? (
        <div className="mt-6 flex items-end justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-wide text-[var(--muted-foreground)]">
              Fascia
            </p>
            <p className="text-lg font-semibold">{matched.label}</p>
            <p className="text-xs text-[var(--muted-foreground)]">
              {matched.maxSizeM2 == null
                ? 'oltre 250 m²'
                : `fino a ${matched.maxSizeM2} m²`}
            </p>
          </div>
          <div className="text-right">
            <p className="text-xs uppercase tracking-wide text-[var(--muted-foreground)]">
              Prezzo
            </p>
            <p className="text-3xl font-semibold tabular-nums">
              €{Math.round(matched.priceCents / 100)}
            </p>
          </div>
        </div>
      ) : (
        <p className="mt-6 text-sm text-red-600">
          Nessuna fascia disponibile per {sizeM2} m².
        </p>
      )}
    </div>
  );
}

function matchTier(tiers: PublicTier[], sizeM2: number): PublicTier | null {
  const sorted = [...tiers].sort((a, b) => {
    if (a.maxSizeM2 == null && b.maxSizeM2 == null) return 0;
    if (a.maxSizeM2 == null) return 1;
    if (b.maxSizeM2 == null) return -1;
    return a.maxSizeM2 - b.maxSizeM2;
  });
  return sorted.find((t) => t.maxSizeM2 == null || sizeM2 <= t.maxSizeM2) ?? null;
}
