import { Body, Controller, Get, HttpCode, Param, ParseUUIDPipe, Patch, Post } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';

import { CurrentUser } from '../../common/auth/current-user.decorator';
import type { TenantContext } from '../../common/tenancy/tenant-context';
import { JobsService } from '../jobs/jobs.service';
import { CreateTourDto, UpdateTourDto } from './dto/tour.dto';
import { ToursService } from './tours.service';

@ApiTags('tours')
@Controller('tours')
export class ToursController {
  constructor(
    private readonly tours: ToursService,
    private readonly jobs: JobsService,
  ) {}

  @Post()
  create(
    @CurrentUser() user: TenantContext,
    @Body() body: CreateTourDto,
  ): Promise<unknown> {
    return this.tours.create(user.tenantId, body.propertyId);
  }

  @Get(':id')
  getById(@Param('id', ParseUUIDPipe) id: string): Promise<unknown> {
    return this.tours.getById(id);
  }

  @Patch(':id')
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: UpdateTourDto,
  ): Promise<unknown> {
    return this.tours.update(id, body);
  }

  @Post(':id/process')
  @HttpCode(202)
  process(
    @CurrentUser() user: TenantContext,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<{ jobId: string }> {
    return this.jobs.startTourPipeline(user.tenantId, id);
  }
}
