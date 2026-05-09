/**
 * Pricing types + formatting helpers for Reloaded.
 *
 * The actual tier data (label, maxSizeM2, priceCents) lives in the database
 * (`pricing_tier_config` table) and is fetched at runtime by
 * `apps/api/src/lib/pricing.service.ts`. This file only exposes:
 *   - the shared `Vertical` and `PricingTier` types,
 *   - `formatEuro` for display,
 *   - `calculateUnitEconomics` for internal margin tracking
 *     (used in admin dashboards, not customer-facing).
 */

export type Vertical = 'REAL_ESTATE' | 'HOSPITALITY';
export type PricingTier = 'XS' | 'S' | 'M' | 'L' | 'XL';

/** Format euro cents to display string, e.g. 6900 -> "€69" */
export function formatEuro(cents: number, opts?: { showCents?: boolean }): string {
  const amount = cents / 100;
  if (opts?.showCents || amount % 1 !== 0) {
    return new Intl.NumberFormat('it-IT', {
      style: 'currency',
      currency: 'EUR',
    }).format(amount);
  }
  return `€${amount}`;
}

/** Estimated unit cost per tour — used for margin tracking, not customer-facing */
export interface UnitEconomics {
  trainingCostCents: number;
  storageCostCentsPerYear: number;
  bandwidthCostCentsPerYear: number;
  failureBufferCents: number;
  supportCostCents: number;
  paymentFeeCents: number;
  totalCostCents: number;
  marginCents: number;
  marginPercent: number;
}

export function calculateUnitEconomics(priceCents: number): UnitEconomics {
  const trainingCostCents = 50; // ~€0.50 GPU
  const storageCostCentsPerYear = 3; // R2 storage of splat
  const bandwidthCostCentsPerYear = 10; // CDN
  const failureBufferCents = 60; // 15% failure rate amortized
  const supportCostCents = 150; // customer support amortized
  const paymentFeeCents = Math.round(priceCents * 0.015 + 25); // Stripe ~1.5% + €0.25

  const totalCostCents =
    trainingCostCents +
    storageCostCentsPerYear +
    bandwidthCostCentsPerYear +
    failureBufferCents +
    supportCostCents +
    paymentFeeCents;

  const marginCents = priceCents - totalCostCents;
  const marginPercent = priceCents > 0 ? (marginCents / priceCents) * 100 : 0;

  return {
    trainingCostCents,
    storageCostCentsPerYear,
    bandwidthCostCentsPerYear,
    failureBufferCents,
    supportCostCents,
    paymentFeeCents,
    totalCostCents,
    marginCents,
    marginPercent,
  };
}
