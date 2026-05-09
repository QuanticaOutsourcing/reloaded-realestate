import { Body, Controller, Get, Patch, Post, Res } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import type { FastifyReply } from 'fastify';

import { CurrentUser } from '../../common/auth/current-user.decorator';
import { Public } from '../../common/auth/public.decorator';
import type { TenantContext } from '../../common/tenancy/tenant-context';
import { CreateTenantDto } from './dto/create-tenant.dto';
import { UpdateBrandingDto } from './dto/update-branding.dto';
import { TenantsService, SignupResult } from './tenants.service';

@ApiTags('tenants')
@Controller('tenants')
export class TenantsController {
  constructor(private readonly tenants: TenantsService) {}

  @Public()
  @Post()
  signup(
    @Body() body: CreateTenantDto,
    @Res({ passthrough: true }) reply: FastifyReply,
  ): Promise<SignupResult> {
    return this.tenants.signup(body, reply);
  }

  @Get('me')
  me(@CurrentUser() user: TenantContext): Promise<unknown> {
    return this.tenants.getCurrent(user.tenantId);
  }

  @Patch('me/branding')
  updateBranding(
    @CurrentUser() user: TenantContext,
    @Body() body: UpdateBrandingDto,
  ): Promise<{ brandConfig: Record<string, unknown> }> {
    return this.tenants.updateBranding(user.tenantId, { ...body });
  }
}
