import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@reloaded/db';
import type { UpdateTourInput } from '@reloaded/shared';

import { PrismaService } from '../../common/prisma/prisma.service';

@Injectable()
export class ToursService {
  constructor(private readonly prisma: PrismaService) {}

  create(tenantId: string, propertyId: string): Promise<unknown> {
    return this.prisma.withTenant(tenantId, async (tx) => {
      const property = await tx.property.findUnique({
        where: { id: propertyId },
        select: { id: true, tenantId: true },
      });
      if (!property) throw new NotFoundException('Property not found');
      return tx.tour.create({
        data: {
          tenantId,
          propertyId,
          status: 'DRAFT',
        },
      });
    });
  }

  async getById(id: string): Promise<unknown> {
    const tour = await this.prisma.withCurrentTenant((tx) =>
      tx.tour.findUnique({ where: { id } }),
    );
    if (!tour) throw new NotFoundException('Tour not found');
    return tour;
  }

  update(id: string, input: UpdateTourInput): Promise<unknown> {
    const data: Prisma.TourUpdateInput = {};
    if (input.hotspots !== undefined) {
      data.hotspots = input.hotspots as unknown as Prisma.InputJsonValue;
    }
    if (input.walkpoints !== undefined) {
      data.walkpoints = input.walkpoints as unknown as Prisma.InputJsonValue;
    }
    if (input.branding !== undefined) {
      data.branding = input.branding as Prisma.InputJsonValue;
    }
    return this.prisma.withCurrentTenant((tx) => tx.tour.update({ where: { id }, data }));
  }
}
