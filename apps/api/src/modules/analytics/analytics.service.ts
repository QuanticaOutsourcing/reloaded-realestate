import { Injectable, NotFoundException } from '@nestjs/common';

import { PrismaService } from '../../common/prisma/prisma.service';
import type { RecordViewDto } from './dto/record-view.dto';

export interface TourStats {
  tourId: string;
  totalViews: number;
  uniqueSessions: number;
  avgDurationSec: number | null;
  byDevice: Record<string, number>;
  last30Days: Array<{ date: string; count: number }>;
}

export interface TenantStats {
  totalViews: number;
  totalTours: number;
  toursReady: number;
  toursProcessing: number;
}

@Injectable()
export class AnalyticsService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Record a tour view from the public viewer. Bypasses RLS by going through
   * the prisma singleton — the viewer is unauthenticated by design and we
   * only do an INSERT into tour_views.
   */
  async recordView(input: RecordViewDto): Promise<void> {
    const tour = await this.prisma.tour.findUnique({
      where: { id: input.tourId },
      select: { id: true },
    });
    if (!tour) throw new NotFoundException('Tour not found');

    await this.prisma.tourView.create({
      data: {
        tourId: input.tourId,
        sessionId: input.sessionId,
        durationSec: input.durationSec,
        device: input.device,
        country: input.country,
        referrer: input.referrer,
      },
    });
  }

  async getTourStats(tenantId: string, tourId: string): Promise<TourStats> {
    return this.prisma.withTenant(tenantId, async (tx) => {
      const tour = await tx.tour.findUnique({
        where: { id: tourId },
        select: { id: true },
      });
      if (!tour) throw new NotFoundException('Tour not found');

      const since = new Date();
      since.setDate(since.getDate() - 30);

      const views = await tx.tourView.findMany({
        where: { tourId, createdAt: { gte: since } },
        select: { sessionId: true, durationSec: true, device: true, createdAt: true },
      });

      const uniqueSessions = new Set(views.map((v) => v.sessionId)).size;
      const durations = views
        .map((v) => v.durationSec)
        .filter((v): v is number => typeof v === 'number');
      const avgDurationSec = durations.length
        ? Math.round(durations.reduce((a, b) => a + b, 0) / durations.length)
        : null;

      const byDevice: Record<string, number> = {};
      for (const v of views) {
        const k = v.device ?? 'unknown';
        byDevice[k] = (byDevice[k] ?? 0) + 1;
      }

      const byDay = new Map<string, number>();
      for (const v of views) {
        const day = v.createdAt.toISOString().slice(0, 10);
        byDay.set(day, (byDay.get(day) ?? 0) + 1);
      }
      const last30Days: Array<{ date: string; count: number }> = [];
      for (let i = 29; i >= 0; i--) {
        const d = new Date();
        d.setDate(d.getDate() - i);
        const key = d.toISOString().slice(0, 10);
        last30Days.push({ date: key, count: byDay.get(key) ?? 0 });
      }

      return {
        tourId,
        totalViews: views.length,
        uniqueSessions,
        avgDurationSec,
        byDevice,
        last30Days,
      };
    });
  }

  async getTenantStats(tenantId: string): Promise<TenantStats> {
    return this.prisma.withTenant(tenantId, async (tx) => {
      const [tours, toursReady, toursProcessing, viewsCount] = await Promise.all([
        tx.tour.count(),
        tx.tour.count({ where: { status: 'READY' } }),
        tx.tour.count({
          where: { status: { in: ['QUEUED', 'COLMAP', 'TRAINING', 'POSTPROCESS'] } },
        }),
        tx.tourView.count(),
      ]);
      return {
        totalViews: viewsCount,
        totalTours: tours,
        toursReady,
        toursProcessing,
      };
    });
  }
}
