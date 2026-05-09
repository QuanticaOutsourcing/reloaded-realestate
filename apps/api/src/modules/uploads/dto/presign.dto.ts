import { createZodDto } from '@anatine/zod-nestjs';
import { z } from 'zod';
import { presignUploadSchema } from '@reloaded/shared';

export class PresignUploadDto extends createZodDto(
  presignUploadSchema.omit({ tourId: true }),
) {}

export const presignUploadResponseSchema = z.object({
  uploadUrl: z.string().url(),
  key: z.string(),
  expiresIn: z.number().int().positive(),
});

export type PresignUploadResponse = z.infer<typeof presignUploadResponseSchema>;
