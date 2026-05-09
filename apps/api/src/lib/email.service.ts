import { Injectable, Logger } from '@nestjs/common';
import { Resend } from 'resend';

import { formatEuro } from '@reloaded/shared';

interface TourReadyInput {
  to: string;
  ownerName: string | null;
  tenantName: string;
  propertyTitle: string;
  publicSlug: string;
  priceCents: number | null;
  viewerBaseUrl: string;
}

interface TourFailedInput {
  to: string;
  ownerName: string | null;
  propertyTitle: string;
  reason: string;
  retryUrl: string;
}

/**
 * Transactional email service via Resend.
 *
 * No-ops if RESEND_API_KEY is missing — useful in dev/CI where we don't want
 * to send real emails. Logs at warn level so the missing config is visible.
 */
@Injectable()
export class EmailService {
  private readonly logger = new Logger(EmailService.name);
  private readonly client: Resend | null;
  private readonly from: string;

  constructor() {
    const apiKey = process.env.RESEND_API_KEY;
    this.from = process.env.RESEND_FROM_EMAIL ?? 'noreply@reloaded.example';
    this.client = apiKey ? new Resend(apiKey) : null;
    if (!this.client) {
      this.logger.warn('RESEND_API_KEY not set — emails will be logged, not sent');
    }
  }

  async sendTourReady(input: TourReadyInput): Promise<void> {
    const tourUrl = `${input.viewerBaseUrl.replace(/\/$/, '')}/${input.publicSlug}`;
    const greeting = input.ownerName ? `Ciao ${input.ownerName}` : 'Ciao';
    const priceLine = input.priceCents
      ? `<p>Importo fatturato: <strong>${formatEuro(input.priceCents)}</strong></p>`
      : '';

    const html = `
      <p>${greeting},</p>
      <p>il tour 3D di <strong>${escapeHtml(input.propertyTitle)}</strong> è pronto.</p>
      <p><a href="${tourUrl}">Apri il tour</a></p>
      ${priceLine}
      <p style="color:#888;font-size:12px;margin-top:32px">
        ${escapeHtml(input.tenantName)} · Reloaded
      </p>
    `;

    await this.dispatch({
      to: input.to,
      subject: `Tour pronto: ${input.propertyTitle}`,
      html,
    });
  }

  async sendTourFailed(input: TourFailedInput): Promise<void> {
    const greeting = input.ownerName ? `Ciao ${input.ownerName}` : 'Ciao';
    const html = `
      <p>${greeting},</p>
      <p>l&rsquo;elaborazione del tour 3D di
        <strong>${escapeHtml(input.propertyTitle)}</strong> non è andata a buon fine.</p>
      <p><strong>Motivo:</strong> ${escapeHtml(input.reason)}</p>
      <p>Puoi caricare un nuovo video per riprovare:
        <a href="${input.retryUrl}">${input.retryUrl}</a>
      </p>
    `;

    await this.dispatch({
      to: input.to,
      subject: `Tour fallito: ${input.propertyTitle}`,
      html,
    });
  }

  private async dispatch(input: {
    to: string;
    subject: string;
    html: string;
  }): Promise<void> {
    if (!this.client) {
      this.logger.log(
        `[email-mock] to=${input.to} subject="${input.subject}" — not sent`,
      );
      return;
    }
    try {
      await this.client.emails.send({
        from: this.from,
        to: input.to,
        subject: input.subject,
        html: input.html,
      });
    } catch (err) {
      // Email failures must not break the calling flow.
      this.logger.error(
        `Resend send failed for ${input.to}: ${err instanceof Error ? err.message : String(err)}`,
      );
    }
  }
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
