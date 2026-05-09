import { createZodDto } from '@anatine/zod-nestjs';
import { jobEventSchema } from '@reloaded/shared';

export class JobEventDto extends createZodDto(jobEventSchema) {}
