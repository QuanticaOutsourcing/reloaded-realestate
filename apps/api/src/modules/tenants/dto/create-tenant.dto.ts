import { createZodDto } from '@anatine/zod-nestjs';
import { z } from 'zod';
import { createTenantSchema } from '@reloaded/shared';

export const createTenantWithOwnerSchema = createTenantSchema.extend({
  ownerPassword: z.string().min(8).max(128),
});

export class CreateTenantDto extends createZodDto(createTenantWithOwnerSchema) {}

export type CreateTenantInput = z.infer<typeof createTenantWithOwnerSchema>;
