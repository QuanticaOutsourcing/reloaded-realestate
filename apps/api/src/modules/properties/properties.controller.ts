import { Body, Controller, Get, Param, ParseUUIDPipe, Post } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';

import { CurrentUser } from '../../common/auth/current-user.decorator';
import type { TenantContext } from '../../common/tenancy/tenant-context';
import { CreatePropertyDto } from './dto/create-property.dto';
import { PropertiesService } from './properties.service';

@ApiTags('properties')
@Controller('properties')
export class PropertiesController {
  constructor(private readonly properties: PropertiesService) {}

  @Get()
  list(): Promise<unknown[]> {
    return this.properties.list();
  }

  @Get(':id')
  getById(@Param('id', ParseUUIDPipe) id: string): Promise<unknown> {
    return this.properties.getById(id);
  }

  @Post()
  create(
    @CurrentUser() user: TenantContext,
    @Body() body: CreatePropertyDto,
  ): Promise<unknown> {
    return this.properties.create(user.tenantId, body);
  }
}
