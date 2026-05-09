import { createZodDto } from '@anatine/zod-nestjs';
import { z } from 'zod';

export const recordViewSchema = z.object({
  tourId: z.string().uuid(),
  sessionId: z.string().min(1).max(64),
  durationSec: z.number().int().nonnegative().max(86_400).optional(),
  device: z.enum(['mobile', 'tablet', 'desktop']).optional(),
  country: z.string().length(2).optional(),
  referrer: z.string().max(500).optional(),
});

export class RecordViewDto extends createZodDto(recordViewSchema) {}
