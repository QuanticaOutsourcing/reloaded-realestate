import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@reloaded/db';
import type { CreatePropertyInput } from '@reloaded/shared';

import { PrismaService } from '../../common/prisma/prisma.service';

@Injectable()
export class PropertiesService {
  constructor(private readonly prisma: PrismaService) {}

  list(): Promise<unknown[]> {
    return this.prisma.withCurrentTenant((tx) =>
      tx.property.findMany({
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          publicSlug: true,
          title: true,
          type: true,
          status: true,
          sizeM2: true,
          city: true,
          createdAt: true,
        },
      }),
    );
  }

  async getById(id: string): Promise<unknown> {
    const property = await this.prisma.withCurrentTenant((tx) =>
      tx.property.findUnique({ where: { id } }),
    );
    if (!property) throw new NotFoundException('Property not found');
    return property;
  }

  create(tenantId: string, input: CreatePropertyInput): Promise<unknown> {
    const { metadata, ...rest } = input;
    return this.prisma.withTenant(tenantId, (tx) =>
      tx.property.create({
        data: {
          ...rest,
          tenantId,
          metadata: metadata as Prisma.InputJsonValue,
        },
      }),
    );
  }
}
