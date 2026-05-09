import { createZodDto } from '@anatine/zod-nestjs';
import { z } from 'zod';

export const updateBrandingSchema = z.object({
  primaryColor: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/, 'must be a hex color like #1f2937')
    .optional(),
  accentColor: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/)
    .optional(),
  logoUrl: z.string().url().max(500).optional(),
  watermark: z.boolean().optional(),
});

export class UpdateBrandingDto extends createZodDto(updateBrandingSchema) {}
