/**
 * Seed initial DB rows that the platform requires to function.
 *
 * Currently seeds:
 *   - Default pricing tier config for REAL_ESTATE and HOSPITALITY (global,
 *     i.e. tenantId NULL — applies to all tenants until overridden).
 *
 * Idempotent: re-running the seed will not duplicate rows; existing global
 * tiers are upserted by (vertical, tier, tenantId IS NULL).
 */
import { PrismaClient, type Vertical, type PricingTier } from '@prisma/client';

const prisma = new PrismaClient();

interface SeedTier {
  vertical: Vertical;
  tier: PricingTier;
  label: string;
  maxSizeM2: number | null;
  priceCents: number;
}

const DEFAULT_TIERS: SeedTier[] = [
  // Real estate — one-shot per tour, includes hosting
  { vertical: 'REAL_ESTATE', tier: 'XS', label: 'Monolocale / studio', maxSizeM2: 50, priceCents: 4900 },
  { vertical: 'REAL_ESTATE', tier: 'S', label: 'Bilocale', maxSizeM2: 100, priceCents: 6900 },
  { vertical: 'REAL_ESTATE', tier: 'M', label: 'Trilocale', maxSizeM2: 150, priceCents: 9900 },
  { vertical: 'REAL_ESTATE', tier: 'L', label: 'Quadrilocale / villa piccola', maxSizeM2: 250, priceCents: 14900 },
  { vertical: 'REAL_ESTATE', tier: 'XL', label: 'Villa / commerciale', maxSizeM2: null, priceCents: 19900 },
  // Hospitality — slightly higher (tour drives recurring bookings for years)
  { vertical: 'HOSPITALITY', tier: 'XS', label: 'Singola camera B&B', maxSizeM2: 50, priceCents: 5900 },
  { vertical: 'HOSPITALITY', tier: 'S', label: 'B&B piccolo / monolocale', maxSizeM2: 100, priceCents: 8900 },
  { vertical: 'HOSPITALITY', tier: 'M', label: 'B&B medio / appartamento', maxSizeM2: 150, priceCents: 12900 },
  { vertical: 'HOSPITALITY', tier: 'L', label: 'Casa vacanze grande', maxSizeM2: 250, priceCents: 17900 },
  { vertical: 'HOSPITALITY', tier: 'XL', label: 'Hotel / dimora storica', maxSizeM2: null, priceCents: 24900 },
];

async function seedPricingTiers(): Promise<void> {
  for (const t of DEFAULT_TIERS) {
    const existing = await prisma.pricingTierConfig.findFirst({
      where: { vertical: t.vertical, tier: t.tier, tenantId: null, validUntil: null },
    });
    if (existing) {
      await prisma.pricingTierConfig.update({
        where: { id: existing.id },
        data: { label: t.label, maxSizeM2: t.maxSizeM2, priceCents: t.priceCents },
      });
      console.log(`[seed] updated pricing ${t.vertical}/${t.tier} = ${t.priceCents}c`);
    } else {
      await prisma.pricingTierConfig.create({
        data: {
          vertical: t.vertical,
          tier: t.tier,
          label: t.label,
          maxSizeM2: t.maxSizeM2,
          priceCents: t.priceCents,
        },
      });
      console.log(`[seed] created pricing ${t.vertical}/${t.tier} = ${t.priceCents}c`);
    }
  }
}

async function main(): Promise<void> {
  await seedPricingTiers();
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
