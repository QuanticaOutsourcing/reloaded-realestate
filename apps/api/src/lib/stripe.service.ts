import { Injectable, Logger } from '@nestjs/common';
import Stripe from 'stripe';

@Injectable()
export class StripeService {
  private readonly logger = new Logger(StripeService.name);
  readonly client: Stripe;
  private readonly webhookSecret: string;

  constructor() {
    const apiKey = process.env.STRIPE_SECRET_KEY;
    if (!apiKey) throw new Error('STRIPE_SECRET_KEY required');
    this.client = new Stripe(apiKey, {
      apiVersion: '2024-06-20',
      typescript: true,
    });
    this.webhookSecret = process.env.STRIPE_WEBHOOK_SECRET ?? '';
  }

  async createCustomer(input: {
    tenantId: string;
    name: string;
    email: string;
  }): Promise<string> {
    const customer = await this.client.customers.create({
      name: input.name,
      email: input.email,
      metadata: { tenantId: input.tenantId },
    });
    return customer.id;
  }

  async createInvoiceItem(input: {
    customerId: string;
    amountCents: number;
    description: string;
    tenantId: string;
    tourId: string;
  }): Promise<string> {
    const item = await this.client.invoiceItems.create({
      customer: input.customerId,
      amount: input.amountCents,
      currency: 'eur',
      description: input.description,
      metadata: { tenantId: input.tenantId, tourId: input.tourId },
    });
    return item.id;
  }

  async createPortalSession(input: {
    customerId: string;
    returnUrl: string;
  }): Promise<string> {
    const session = await this.client.billingPortal.sessions.create({
      customer: input.customerId,
      return_url: input.returnUrl,
    });
    return session.url;
  }

  verifyWebhook(rawBody: Buffer | string, signature: string): Stripe.Event {
    if (!this.webhookSecret) {
      throw new Error('STRIPE_WEBHOOK_SECRET not configured');
    }
    return this.client.webhooks.constructEvent(rawBody, signature, this.webhookSecret);
  }
}
