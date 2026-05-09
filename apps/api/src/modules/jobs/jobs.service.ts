import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { Prisma } from '@reloaded/db';
import type { JobEvent } from '@reloaded/shared';

import { PrismaService } from '../../common/prisma/prisma.service';
import { EmailService } from '../../lib/email.service';
import { PricingService } from '../../lib/pricing.service';
import { QUEUE_NAMES, QueueService, Tier } from '../../lib/queue.service';
import { BillingService } from '../billing/billing.service';

@Injectable()
export class JobsService {
  private readonly logger = new Logger(JobsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly queue: QueueService,
    private readonly billing: BillingService,
    private readonly pricing: PricingService,
    private readonly email: EmailService,
  ) {}

  async startTourPipeline(tenantId: string, tourId: string): Promise<{ jobId: string }> {
    const tier = await this.resolveTier(tenantId, tourId);

    return this.prisma.withTenant(tenantId, async (tx) => {
      const tour = await tx.tour.findUnique({
        where: { id: tourId },
        select: { id: true, status: true, uploadBundleKey: true, tenantId: true },
      });
      if (!tour) throw new NotFoundException('Tour not found');
      if (!tour.uploadBundleKey) {
        throw new NotFoundException('Tour has no uploaded source — upload first');
      }

      const job = await tx.job.create({
        data: { tenantId, tourId, type: 'COLMAP', status: 'PENDING' },
        select: { id: true },
      });

      await tx.tour.update({
        where: { id: tourId },
        data: { status: 'QUEUED', pricingTier: tier },
      });

      const bullJobId = await this.queue.enqueue(QUEUE_NAMES.COLMAP, {
        jobId: job.id,
        tenantId,
        tourId,
        uploadBundleKey: tour.uploadBundleKey,
        tier,
      });
      await tx.job.update({ where: { id: job.id }, data: { bullJobId } });

      return { jobId: job.id };
    });
  }

  async handleEvent(event: JobEvent): Promise<void> {
    const job = await this.prisma.job.findUnique({
      where: { id: event.jobId },
      select: {
        id: true,
        tenantId: true,
        tourId: true,
        type: true,
        status: true,
      },
    });
    if (!job) {
      this.logger.warn({ event }, 'job event for unknown job — dropping');
      return;
    }

    switch (event.event) {
      case 'job.started':
        await this.prisma.withTenant(job.tenantId, (tx) =>
          tx.job.update({
            where: { id: job.id },
            data: {
              status: 'RUNNING',
              startedAt: new Date(event.startedAt),
              podId: event.podId,
            },
          }),
        );
        return;

      case 'job.progress':
        return;

      case 'job.succeeded':
        await this.onJobSucceeded(job, event);
        return;

      case 'job.failed':
        await this.onJobFailed(job, event);
        return;
    }
  }

  private async onJobSucceeded(
    job: { id: string; tenantId: string; tourId: string; type: 'COLMAP' | 'TRAIN' | 'POSTPROCESS' | 'THUMBNAIL' },
    event: Extract<JobEvent, { event: 'job.succeeded' }>,
  ): Promise<void> {
    await this.prisma.withTenant(job.tenantId, async (tx) => {
      await tx.job.update({
        where: { id: job.id },
        data: {
          status: 'SUCCESS',
          finishedAt: new Date(event.finishedAt),
          result: event.result as Prisma.InputJsonValue,
          costCents: event.costCents,
        },
      });

      if (job.type === 'COLMAP') {
        const colmapKey = stringField(event.result, 'colmapKey');
        const imagesKey = stringField(event.result, 'imagesKey');
        if (!colmapKey || !imagesKey) {
          throw new Error('COLMAP succeeded without colmapKey/imagesKey in result');
        }
        const tier = await this.tierFromTour(tx, job.tourId);

        await tx.tour.update({
          where: { id: job.tourId },
          data: { status: 'TRAINING' },
        });
        const next = await tx.job.create({
          data: { tenantId: job.tenantId, tourId: job.tourId, type: 'TRAIN', status: 'PENDING' },
          select: { id: true },
        });
        const bullJobId = await this.queue.enqueue(QUEUE_NAMES.TRAIN, {
          jobId: next.id,
          tenantId: job.tenantId,
          tourId: job.tourId,
          colmapKey,
          imagesKey,
          tier,
        });
        await tx.job.update({ where: { id: next.id }, data: { bullJobId } });
      } else if (job.type === 'TRAIN') {
        const plyKey = stringField(event.result, 'plyKey');
        if (!plyKey) {
          throw new Error('TRAIN succeeded without plyKey in result');
        }

        await tx.tour.update({
          where: { id: job.tourId },
          data: { status: 'POSTPROCESS', splatPlyKey: plyKey },
        });
        const next = await tx.job.create({
          data: {
            tenantId: job.tenantId,
            tourId: job.tourId,
            type: 'POSTPROCESS',
            status: 'PENDING',
          },
          select: { id: true },
        });
        const bullJobId = await this.queue.enqueue(QUEUE_NAMES.POSTPROCESS, {
          jobId: next.id,
          tenantId: job.tenantId,
          tourId: job.tourId,
          plyKey,
        });
        await tx.job.update({ where: { id: next.id }, data: { bullJobId } });
      } else if (job.type === 'POSTPROCESS') {
        const manifestKey = stringField(event.result, 'manifestKey');
        const thumbnailKey = stringField(event.result, 'thumbnailKey');
        const posterKey = stringField(event.result, 'posterKey');
        const totalSizeMB = numberField(event.result, 'totalSizeMB');

        await tx.tour.update({
          where: { id: job.tourId },
          data: {
            status: 'READY',
            publishedAt: new Date(),
            splatManifestKey: manifestKey,
            thumbnailKey,
            posterKey,
            totalSizeMB,
          },
        });
      }
    });

    // Charge + email after the transaction completes — external calls must
    // not run inside the DB transaction (could leak network under lock).
    if (job.type === 'POSTPROCESS') {
      try {
        await this.billing.chargeForReadyTour(job.tenantId, job.tourId);
      } catch (err) {
        this.logger.error(
          { err, tourId: job.tourId },
          'failed to charge for ready tour — manual reconciliation needed',
        );
      }
      void this.notifyTourReady(job.tenantId, job.tourId).catch((err) => {
        this.logger.warn(
          { err, tourId: job.tourId },
          'tour-ready email dispatch failed (non-fatal)',
        );
      });
    }
  }

  private async notifyTourReady(tenantId: string, tourId: string): Promise<void> {
    const data = await this.prisma.withTenant(tenantId, (tx) =>
      tx.tour.findUnique({
        where: { id: tourId },
        select: {
          property: { select: { title: true, publicSlug: true } },
          priceCents: true,
          tenant: {
            select: {
              name: true,
              users: {
                where: { role: 'OWNER' },
                take: 1,
                select: { email: true, name: true },
              },
            },
          },
        },
      }),
    );
    const owner = data?.tenant.users[0];
    if (!data || !owner) return;
    await this.email.sendTourReady({
      to: owner.email,
      ownerName: owner.name,
      tenantName: data.tenant.name,
      propertyTitle: data.property.title,
      publicSlug: data.property.publicSlug,
      priceCents: data.priceCents,
      viewerBaseUrl: process.env.NEXT_PUBLIC_VIEWER_URL ?? 'http://localhost:3001',
    });
  }

  private async onJobFailed(
    job: { id: string; tenantId: string; tourId: string },
    event: Extract<JobEvent, { event: 'job.failed' }>,
  ): Promise<void> {
    await this.prisma.withTenant(job.tenantId, async (tx) => {
      await tx.job.update({
        where: { id: job.id },
        data: {
          status: 'FAILED',
          finishedAt: new Date(event.finishedAt),
          error: event.error,
        },
      });
      await tx.tour.update({
        where: { id: job.tourId },
        data: { status: 'FAILED' },
      });
    });

    void this.notifyTourFailed(job.tenantId, job.tourId, event.error).catch((err) => {
      this.logger.warn(
        { err, tourId: job.tourId },
        'tour-failed email dispatch failed (non-fatal)',
      );
    });
  }

  private async notifyTourFailed(
    tenantId: string,
    tourId: string,
    reason: string,
  ): Promise<void> {
    const data = await this.prisma.withTenant(tenantId, (tx) =>
      tx.tour.findUnique({
        where: { id: tourId },
        select: {
          property: { select: { title: true } },
          tenant: {
            select: {
              users: {
                where: { role: 'OWNER' },
                take: 1,
                select: { email: true, name: true },
              },
            },
          },
        },
      }),
    );
    const owner = data?.tenant.users[0];
    if (!data || !owner) return;
    const baseUrl = process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000';
    await this.email.sendTourFailed({
      to: owner.email,
      ownerName: owner.name,
      propertyTitle: data.property.title,
      reason,
      retryUrl: `${baseUrl}/app/tours/${tourId}/upload`,
    });
  }

  private async resolveTier(tenantId: string, tourId: string): Promise<Tier> {
    const tour = await this.prisma.withTenant(tenantId, (tx) =>
      tx.tour.findUnique({
        where: { id: tourId },
        select: {
          property: { select: { sizeM2: true } },
          tenant: { select: { vertical: true } },
        },
      }),
    );
    if (!tour) return 'M';
    const sizeM2 = tour.property.sizeM2 ?? 100;
    const resolved = await this.pricing.getTierForSize(
      tenantId,
      tour.tenant.vertical,
      sizeM2,
    );
    return resolved.tier;
  }

  private async tierFromTour(
    tx: Prisma.TransactionClient,
    tourId: string,
  ): Promise<Tier> {
    const tour = await tx.tour.findUnique({
      where: { id: tourId },
      select: {
        tenantId: true,
        property: { select: { sizeM2: true } },
        tenant: { select: { vertical: true } },
      },
    });
    if (!tour) return 'M';
    const sizeM2 = tour.property.sizeM2 ?? 100;
    const resolved = await this.pricing.getTierForSize(
      tour.tenantId,
      tour.tenant.vertical,
      sizeM2,
    );
    return resolved.tier;
  }
}

function stringField(result: Record<string, unknown>, key: string): string | null {
  const value = result[key];
  return typeof value === 'string' && value.length > 0 ? value : null;
}

function numberField(result: Record<string, unknown>, key: string): number | null {
  const value = result[key];
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}
