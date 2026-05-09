import { All, Controller, Req, Res } from '@nestjs/common';
import type { FastifyReply, FastifyRequest } from 'fastify';

import { auth } from './auth.config';
import { Public } from './public.decorator';

@Public()
@Controller({ path: 'api/auth', version: undefined })
export class AuthController {
  @All('*')
  async handler(
    @Req() req: FastifyRequest,
    @Res() reply: FastifyReply,
  ): Promise<void> {
    const url = new URL(
      req.url,
      `${req.protocol}://${req.headers.host ?? 'localhost'}`,
    );

    const headers = new Headers();
    for (const [key, value] of Object.entries(req.headers)) {
      if (typeof value === 'string') headers.set(key, value);
      else if (Array.isArray(value)) headers.set(key, value.join(','));
    }

    const method = req.method.toUpperCase();
    const hasBody = method !== 'GET' && method !== 'HEAD';
    const body = hasBody && req.body ? JSON.stringify(req.body) : undefined;

    const fetchRequest = new Request(url.toString(), {
      method,
      headers,
      body,
    });

    const response = await auth.handler(fetchRequest);

    void reply.status(response.status);
    response.headers.forEach((value, key) => {
      void reply.header(key, value);
    });
    const responseBody = await response.text();
    void reply.send(responseBody.length > 0 ? responseBody : undefined);
  }
}
