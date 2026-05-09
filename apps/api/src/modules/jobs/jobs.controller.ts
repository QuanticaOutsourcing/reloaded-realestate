import { Body, Controller, HttpCode, Post, UseGuards } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import type { JobEvent } from '@reloaded/shared';

import { Public } from '../../common/auth/public.decorator';
import { JobEventDto } from './dto/job-event.dto';
import { InternalTokenGuard } from './internal-token.guard';
import { JobsService } from './jobs.service';

@ApiTags('jobs-internal')
@Public()
@UseGuards(InternalTokenGuard)
@Controller('internal/jobs')
export class JobsController {
  constructor(private readonly jobs: JobsService) {}

  @Post('events')
  @HttpCode(202)
  async event(@Body() body: JobEventDto): Promise<{ ok: true }> {
    await this.jobs.handleEvent(body as unknown as JobEvent);
    return { ok: true };
  }
}
