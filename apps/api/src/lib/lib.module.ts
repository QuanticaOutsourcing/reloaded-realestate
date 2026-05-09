import { Global, Module } from '@nestjs/common';

import { EmailService } from './email.service';
import { PricingService } from './pricing.service';
import { QueueService } from './queue.service';
import { R2Service } from './r2.service';
import { StripeService } from './stripe.service';

@Global()
@Module({
  providers: [EmailService, PricingService, QueueService, R2Service, StripeService],
  exports: [EmailService, PricingService, QueueService, R2Service, StripeService],
})
export class LibModule {}
