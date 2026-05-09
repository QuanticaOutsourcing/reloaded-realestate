import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Headers,
  Logger,
  Post,
  Req,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import type { FastifyRequest } from 'fastify';
import { z } from 'zod';
import { createZodDto } from '@anatine/zod-nestjs';

import { CurrentUser } from '../../common/auth/current-user.decorator';
import { Public } from '../../common/auth/public.decorator';
import type { TenantContext } from '../../common/tenancy/tenant-context';
import { StripeService } from '../../lib/stripe.service';
import { BillingService } from './billing.service';

const portalSchema = z.object({
  returnUrl: z.string().url(),
});
class PortalDto extends createZodDto(portalSchema) {}

interface RawBodyRequest extends FastifyRequest {
  rawBody?: Buffer;
}

@ApiTags('billing')
@Controller('billing')
export class BillingController {
  private readonly logger = new Logger(BillingController.name);

  constructor(
    private readonly billing: BillingService,
    private readonly stripe: StripeService,
  ) {}

  @Post('portal')
  portal(
    @CurrentUser() user: TenantContext,
    @Body() body: PortalDto,
  ): Promise<{ url: string }> {
    return this.billing.createPortalSession(user.tenantId, body.returnUrl);
  }

  @Get('invoices')
  invoices(@CurrentUser() user: TenantContext): Promise<unknown[]> {
    return this.billing.listInvoices(user.tenantId);
  }

  @Public()
  @Post('webhook')
  async webhook(
    @Req() req: RawBodyRequest,
    @Headers('stripe-signature') signature: string,
  ): Promise<{ received: true }> {
    if (!signature) throw new BadRequestException('Missing stripe-signature header');
    if (!req.rawBody) throw new BadRequestException('Missing raw body');

    let event;
    try {
      event = this.stripe.verifyWebhook(req.rawBody, signature);
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      this.logger.warn({ err: message }, 'stripe webhook signature invalid');
      throw new BadRequestException(`Invalid signature: ${message}`);
    }

    await this.billing.handleWebhookEvent(event);
    return { received: true };
  }
}
