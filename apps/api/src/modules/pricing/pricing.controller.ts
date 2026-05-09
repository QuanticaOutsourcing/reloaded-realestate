import { Controller, Get, NotFoundException, Param } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import type { Vertical } from '@reloaded/db';

import { CurrentUser } from '../../common/auth/current-user.decorator';
import { Public } from '../../common/auth/public.decorator';
import type { TenantContext } from '../../common/tenancy/tenant-context';
import { PricingService, ResolvedTier } from '../../lib/pricing.service';

const VERTICALS: ReadonlySet<Vertical> = new Set(['REAL_ESTATE', 'HOSPITALITY']);

@ApiTags('pricing')
@Controller()
export class PricingController {
  constructor(private readonly pricing: PricingService) {}

  /**
   * Public pricing endpoint for the marketing site (`/prezzi`). Returns the
   * global default tiers for the requested vertical — no tenant context.
   */
  @Public()
  @Get('public/pricing/:vertical')
  async publicTiers(
    @Param('vertical') verticalParam: string,
  ): Promise<{ vertical: Vertical; tiers: ResolvedTier[] }> {
    const vertical = parseVertical(verticalParam);
    const tiers = await this.pricing.getTiers(null, vertical);
    return { vertical, tiers };
  }

  /**
   * Authenticated tenant-scoped pricing — returns the tenant's effective
   * tiers (overrides if any, defaults otherwise). Used by the dashboard to
   * show the agency what they actually pay.
   */
  @Get('pricing/me')
  async myTiers(
    @CurrentUser() user: TenantContext,
  ): Promise<{ tiers: Record<Vertical, ResolvedTier[]> }> {
    const [realEstate, hospitality] = await Promise.all([
      this.pricing.getTiers(user.tenantId, 'REAL_ESTATE'),
      this.pricing.getTiers(user.tenantId, 'HOSPITALITY'),
    ]);
    return {
      tiers: {
        REAL_ESTATE: realEstate,
        HOSPITALITY: hospitality,
      },
    };
  }
}

function parseVertical(value: string): Vertical {
  const normalised = value.toUpperCase();
  if (!VERTICALS.has(normalised as Vertical)) {
    throw new NotFoundException(`Unknown vertical: ${value}`);
  }
  return normalised as Vertical;
}
