import { Injectable, NotFoundException } from '@nestjs/common';
import type { PricingTier, PricingTierConfig, Vertical } from '@reloaded/db';

import { PrismaService } from '../common/prisma/prisma.service';

export type Tier = PricingTier;

export interface ResolvedTier {
  tier: Tier;
  label: string;
  maxSizeM2: number | null;
  priceCents: number;
  currency: string;
}

interface CacheEntry {
  tiers: ResolvedTier[];
  expiresAt: number;
}

const CACHE_TTL_MS = 5 * 60_000;

/**
 * DB-backed pricing engine.
 *
 * Reads `pricing_tier_config` rows, prefers tenant-scoped overrides, falls
 * back to global defaults. Tiers within a (tenant, vertical) bucket are
 * sorted by maxSizeM2 ascending — NULL means "catch-all" and lives at the
 * end. The first tier whose maxSizeM2 is >= sizeM2 (or NULL) wins.
 *
 * Results are cached in-memory per (tenantId, vertical) for 5 minutes. Call
 * `invalidate()` when the admin updates pricing.
 */
@Injectable()
export class PricingService {
  private readonly cache = new Map<string, CacheEntry>();

  constructor(private readonly prisma: PrismaService) {}

  async getTiers(
    tenantId: string | null,
    vertical: Vertical,
  ): Promise<ResolvedTier[]> {
    const key = `${tenantId ?? 'global'}:${vertical}`;
    const cached = this.cache.get(key);
    if (cached && cached.expiresAt > Date.now()) return cached.tiers;

    const tiers = await this.loadTiers(tenantId, vertical);
    this.cache.set(key, { tiers, expiresAt: Date.now() + CACHE_TTL_MS });
    return tiers;
  }

  async getTierForSize(
    tenantId: string | null,
    vertical: Vertical,
    sizeM2: number,
  ): Promise<ResolvedTier> {
    const tiers = await this.getTiers(tenantId, vertical);
    const matched = tiers.find((t) => t.maxSizeM2 == null || sizeM2 <= t.maxSizeM2);
    if (!matched) {
      throw new NotFoundException(
        `No pricing tier defined for ${vertical} at ${sizeM2} m²`,
      );
    }
    return matched;
  }

  async getPriceForTour(
    tenantId: string | null,
    vertical: Vertical,
    sizeM2: number,
  ): Promise<number> {
    const tier = await this.getTierForSize(tenantId, vertical, sizeM2);
    return tier.priceCents;
  }

  invalidate(tenantId?: string | null): void {
    if (tenantId === undefined) {
      this.cache.clear();
      return;
    }
    const prefix = `${tenantId ?? 'global'}:`;
    for (const key of this.cache.keys()) {
      if (key.startsWith(prefix)) this.cache.delete(key);
    }
  }

  private async loadTiers(
    tenantId: string | null,
    vertical: Vertical,
  ): Promise<ResolvedTier[]> {
    const now = new Date();
    const validityFilter = {
      validFrom: { lte: now },
      OR: [{ validUntil: null }, { validUntil: { gt: now } }],
    };

    if (tenantId) {
      const overrides = await this.prisma.pricingTierConfig.findMany({
        where: { tenantId, vertical, ...validityFilter },
      });
      if (overrides.length > 0) return sortAndProject(overrides);
    }

    const defaults = await this.prisma.pricingTierConfig.findMany({
      where: { tenantId: null, vertical, ...validityFilter },
    });
    return sortAndProject(defaults);
  }
}

function sortAndProject(rows: PricingTierConfig[]): ResolvedTier[] {
  const sorted = [...rows].sort((a, b) => {
    if (a.maxSizeM2 == null && b.maxSizeM2 == null) return 0;
    if (a.maxSizeM2 == null) return 1;
    if (b.maxSizeM2 == null) return -1;
    return a.maxSizeM2 - b.maxSizeM2;
  });
  return sorted.map((r) => ({
    tier: r.tier,
    label: r.label,
    maxSizeM2: r.maxSizeM2,
    priceCents: r.priceCents,
    currency: r.currency,
  }));
}
