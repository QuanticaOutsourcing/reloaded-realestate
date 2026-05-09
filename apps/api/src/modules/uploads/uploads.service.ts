import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';

import { PrismaService } from '../../common/prisma/prisma.service';
import { R2Service } from '../../lib/r2.service';
import type { PresignUploadResponse } from './dto/presign.dto';

const ALLOWED_CONTENT_TYPES = new Set([
  'video/mp4',
  'video/quicktime',
  'video/x-matroska',
  'application/zip',
  'application/x-zip-compressed',
]);

@Injectable()
export class UploadsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly r2: R2Service,
  ) {}

  async presignTourUpload(
    tourId: string,
    input: { filename: string; contentType: string; contentLength: number },
  ): Promise<PresignUploadResponse> {
    if (!ALLOWED_CONTENT_TYPES.has(input.contentType)) {
      throw new BadRequestException(`Unsupported content type: ${input.contentType}`);
    }

    const tour = await this.prisma.withCurrentTenant((tx) =>
      tx.tour.findUnique({ where: { id: tourId }, select: { id: true } }),
    );
    if (!tour) throw new NotFoundException('Tour not found');

    const safeName = input.filename.replace(/[^\w.-]/g, '_').slice(0, 200);
    const key = `tours/${tourId}/source/${Date.now()}-${safeName}`;
    const expiresIn = 600;

    const uploadUrl = await this.r2.getPresignedPutUrl({
      key,
      contentType: input.contentType,
      contentLength: input.contentLength,
      expiresIn,
    });

    await this.prisma.withCurrentTenant((tx) =>
      tx.tour.update({
        where: { id: tourId },
        data: {
          uploadBundleKey: key,
          status: 'UPLOADING',
          sourceFormat: input.contentType.startsWith('video/') ? 'VIDEO' : 'MIXED',
        },
      }),
    );

    return { uploadUrl, key, expiresIn };
  }
}
