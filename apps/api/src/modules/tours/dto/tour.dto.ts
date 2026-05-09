import { createZodDto } from '@anatine/zod-nestjs';
import { createTourSchema, updateTourSchema } from '@reloaded/shared';

export class CreateTourDto extends createZodDto(createTourSchema) {}
export class UpdateTourDto extends createZodDto(updateTourSchema) {}
