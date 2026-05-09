import { createZodDto } from '@anatine/zod-nestjs';
import { createPropertySchema } from '@reloaded/shared';

export class CreatePropertyDto extends createZodDto(createPropertySchema) {}
