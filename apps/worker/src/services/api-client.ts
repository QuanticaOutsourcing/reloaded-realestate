import { request } from 'undici';
import type { JobEvent } from '@reloaded/shared';

import { env } from '../config/env.js';
import { logger } from '../utils/logger.js';

export class ApiClient {
  private readonly baseUrl: string;
  private readonly token: string;

  constructor() {
    this.baseUrl = env.API_URL.replace(/\/$/, '');
    this.token = env.INTERNAL_API_TOKEN;
  }

  async sendJobEvent(event: JobEvent): Promise<void> {
    const url = `${this.baseUrl}/api/v1/internal/jobs/events`;
    const { statusCode, body } = await request(url, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-internal-token': this.token,
      },
      body: JSON.stringify(event),
    });
    if (statusCode >= 400) {
      const text = await body.text();
      logger.error({ statusCode, text, event }, 'api webhook failed');
      throw new Error(`api webhook ${statusCode}: ${text}`);
    }
  }
}

export const apiClient = new ApiClient();
