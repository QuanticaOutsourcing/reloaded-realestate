import { describe, expect, it } from 'vitest';

import { calculateUnitEconomics, formatEuro } from './pricing';

describe('formatEuro', () => {
  it('formats whole euros without decimals', () => {
    expect(formatEuro(6900)).toBe('€69');
    expect(formatEuro(1000)).toBe('€10');
  });

  it('formats fractional euros with decimals', () => {
    expect(formatEuro(6950)).toMatch(/69[,.]50/);
  });

  it('forces decimals when showCents is true', () => {
    expect(formatEuro(6900, { showCents: true })).toMatch(/69[,.]00/);
  });
});

describe('calculateUnitEconomics', () => {
  it('produces a positive margin on the M tier price', () => {
    const e = calculateUnitEconomics(9900);
    expect(e.totalCostCents).toBeGreaterThan(0);
    expect(e.marginCents).toBe(e.totalCostCents > 0 ? 9900 - e.totalCostCents : 0);
    expect(e.marginPercent).toBeGreaterThan(0);
  });

  it('handles zero price gracefully', () => {
    const e = calculateUnitEconomics(0);
    expect(e.marginPercent).toBe(0);
    expect(e.marginCents).toBeLessThan(0);
  });

  it('Stripe fee is roughly 1.5% + €0.25', () => {
    const e = calculateUnitEconomics(10000);
    expect(e.paymentFeeCents).toBe(Math.round(10000 * 0.015 + 25));
  });
});
