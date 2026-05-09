import { Body, Controller, Get, HttpCode, Param, ParseUUIDPipe, Post } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';

import { CurrentUser } from '../../common/auth/current-user.decorator';
import { Public } from '../../common/auth/public.decorator';
import type { TenantContext } from '../../common/tenancy/tenant-context';
import { AnalyticsService, TenantStats, TourStats } from './analytics.service';
import { RecordViewDto } from './dto/record-view.dto';

@ApiTags('analytics')
@Controller()
export class AnalyticsController {
  constructor(private readonly analytics: AnalyticsService) {}

  @Public()
  @Post('public/views')
  @HttpCode(202)
  async recordView(@Body() body: RecordViewDto): Promise<{ ok: true }> {
    await this.analytics.recordView(body);
    return { ok: true };
  }

  @Get('analytics/overview')
  overview(@CurrentUser() user: TenantContext): Promise<TenantStats> {
    return this.analytics.getTenantStats(user.tenantId);
  }

  @Get('analytics/tours/:id')
  tourStats(
    @CurrentUser() user: TenantContext,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<TourStats> {
    return this.analytics.getTourStats(user.tenantId, id);
  }
}
