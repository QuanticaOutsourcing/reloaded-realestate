import {
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@reloaded/db';
import { formatEuro } from '@reloaded/shared';
import type Stripe from 'stripe';

import { PrismaService } from '../../common/prisma/prisma.service';
import { PricingService } from '../../lib/pricing.service';
import { StripeService } from '../../lib/stripe.service';

@Injectable()
export class BillingService {
  private readonly logger = new Logger(BillingService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly stripe: StripeService,
    private readonly pricing: PricingService,
  ) {}

  /**
   * Snapshot pricing for a tour that just became READY: compute price from
   * tier (or fall back to size→tier), create a Stripe InvoiceItem on the
   * tenant's customer, persist priceCents/invoiceItemId on the Tour. Idempotent
   * on Tour.invoiceItemId — re-running on an already-charged tour is a no-op.
   */
  async chargeForReadyTour(tenantId: string, tourId: string): Promise<void> {
    const data = await this.prisma.withTenant(tenantId, (tx) =>
      tx.tour.findUnique({
        where: { id: tourId },
        select: {
          id: true,
          status: true,
          pricingTier: true,
          priceCents: true,
          invoiceItemId: true,
          property: { select: { sizeM2: true, title: true } },
          tenant: {
            select: { id: true, name: true, vertical: true, stripeCustomerId: true },
          },
        },
      }),
    );
    if (!data) throw new NotFoundException('Tour not found');
    if (data.status !== 'READY') return;
    if (data.invoiceItemId) {
      this.logger.debug({ tourId }, 'tour already charged; skipping');
      return;
    }
    if (!data.tenant.stripeCustomerId) {
      this.logger.warn(
        { tenantId, tourId },
        'no stripeCustomerId on tenant — cannot charge; tour will be free',
      );
      return;
    }

    const sizeM2 = data.property.sizeM2 ?? 100;
    const resolved = await this.pricing.getTierForSize(
      data.tenant.id,
      data.tenant.vertical,
      sizeM2,
    );
    const tier = data.pricingTier ?? resolved.tier;
    const priceCents = resolved.priceCents;

    const description = `Tour 3D — ${data.property.title} (${tier}, ${sizeM2} m²)`;

    let invoiceItemId: string;
    try {
      invoiceItemId = await this.stripe.createInvoiceItem({
        customerId: data.tenant.stripeCustomerId,
        amountCents: priceCents,
        description,
        tenantId: data.tenant.id,
        tourId: data.id,
      });
    } catch (err) {
      this.logger.error({ err, tourId }, 'stripe createInvoiceItem failed');
      throw err;
    }

    await this.prisma.withTenant(tenantId, (tx) =>
      tx.tour.update({
        where: { id: tourId },
        data: { priceCents, invoiceItemId, pricingTier: tier },
      }),
    );

    this.logger.log(
      `tour charged: ${formatEuro(priceCents)} tour=${tourId} invoiceItem=${invoiceItemId}`,
    );
  }

  /**
   * Create a Stripe Customer Portal session URL for the current tenant. The
   * tenant must already have a stripeCustomerId; we create one lazily here if
   * missing.
   */
  async createPortalSession(
    tenantId: string,
    returnUrl: string,
  ): Promise<{ url: string }> {
    const tenant = await this.prisma.tenant.findUnique({
      where: { id: tenantId },
      select: {
        id: true,
        name: true,
        stripeCustomerId: true,
        users: { take: 1, select: { email: true }, where: { role: 'OWNER' } },
      },
    });
    if (!tenant) throw new NotFoundException('Tenant not found');

    let customerId = tenant.stripeCustomerId;
    if (!customerId) {
      const ownerEmail = tenant.users[0]?.email;
      if (!ownerEmail) throw new ConflictException('No owner email on tenant');
      customerId = await this.stripe.createCustomer({
        tenantId: tenant.id,
        name: tenant.name,
        email: ownerEmail,
      });
      await this.prisma.tenant.update({
        where: { id: tenant.id },
        data: { stripeCustomerId: customerId },
      });
    }

    const url = await this.stripe.createPortalSession({ customerId, returnUrl });
    return { url };
  }

  async listInvoices(tenantId: string): Promise<Array<{
    id: string;
    status: string;
    totalCents: number;
    currency: string;
    paidAt: string | null;
    hostedInvoiceUrl: string | null;
    createdAt: string;
  }>> {
    const invoices = await this.prisma.invoice.findMany({
      where: { tenantId },
      orderBy: { createdAt: 'desc' },
      take: 50,
      select: {
        id: true,
        status: true,
        totalCents: true,
        currency: true,
        paidAt: true,
        hostedInvoiceUrl: true,
        createdAt: true,
      },
    });
    return invoices.map((i) => ({
      ...i,
      paidAt: i.paidAt?.toISOString() ?? null,
      createdAt: i.createdAt.toISOString(),
    }));
  }

  /**
   * Handle Stripe webhook events. Currently wires invoice.* events to update
   * our local Invoice records. Customer/subscription events are no-ops.
   */
  async handleWebhookEvent(event: Stripe.Event): Promise<void> {
    switch (event.type) {
      case 'invoice.paid':
      case 'invoice.payment_succeeded':
        await this.upsertInvoiceFromStripe(event.data.object as Stripe.Invoice, 'PAID');
        return;
      case 'invoice.payment_failed':
        await this.upsertInvoiceFromStripe(
          event.data.object as Stripe.Invoice,
          'UNCOLLECTIBLE',
        );
        return;
      default:
        this.logger.debug({ type: event.type }, 'stripe webhook: ignored event');
        return;
    }
  }

  private async upsertInvoiceFromStripe(
    invoice: Stripe.Invoice,
    status: 'PAID' | 'UNCOLLECTIBLE',
  ): Promise<void> {
    if (!invoice.customer) {
      this.logger.warn({ invoiceId: invoice.id }, 'invoice without customer; ignoring');
      return;
    }
    const customerId =
      typeof invoice.customer === 'string' ? invoice.customer : invoice.customer.id;
    const tenant = await this.prisma.tenant.findFirst({
      where: { stripeCustomerId: customerId },
      select: { id: true },
    });
    if (!tenant) {
      this.logger.warn({ customerId }, 'invoice for unknown stripe customer');
      return;
    }

    const data: Prisma.InvoiceUpsertArgs['create'] = {
      tenantId: tenant.id,
      stripeInvoiceId: invoice.id,
      number: invoice.number ?? null,
      status,
      amountCents: invoice.amount_due,
      taxCents: invoice.tax ?? 0,
      totalCents: invoice.total,
      currency: invoice.currency ?? 'eur',
      periodStart: invoice.period_start ? new Date(invoice.period_start * 1000) : null,
      periodEnd: invoice.period_end ? new Date(invoice.period_end * 1000) : null,
      pdfUrl: invoice.invoice_pdf ?? null,
      hostedInvoiceUrl: invoice.hosted_invoice_url ?? null,
      paidAt: status === 'PAID' ? new Date() : null,
    };

    await this.prisma.invoice.upsert({
      where: { stripeInvoiceId: invoice.id },
      create: data,
      update: {
        status: data.status,
        amountCents: data.amountCents,
        taxCents: data.taxCents,
        totalCents: data.totalCents,
        pdfUrl: data.pdfUrl,
        hostedInvoiceUrl: data.hostedInvoiceUrl,
        paidAt: data.paidAt,
      },
    });
  }
}
