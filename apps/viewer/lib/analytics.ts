import 'server-only';
import { headers } from 'next/headers';
import { randomUUID } from 'node:crypto';

const API_URL =
  process.env.NEXT_PUBLIC_API_URL ?? process.env.API_URL ?? 'http://localhost:4000';

/**
 * Fire-and-forget tour view recording. We do this server-side from the RSC
 * page so we get reliable device detection (User-Agent), no client JS needed
 * for the metric, and no CORS hop.
 *
 * The session id is derived per-request — we trade per-user uniqueness for
 * zero cookie footprint on public tours. Refine to a signed cookie when GDPR
 * scope kicks in.
 */
export async function recordTourView(tourId: string): Promise<void> {
  try {
    const h = await headers();
    const userAgent = h.get('user-agent') ?? '';
    const referrer = h.get('referer') ?? undefined;

    const device: 'mobile' | 'tablet' | 'desktop' = /Mobi|Android.+Mobile/i.test(userAgent)
      ? 'mobile'
      : /iPad|Tablet|Android(?!.*Mobile)/i.test(userAgent)
        ? 'tablet'
        : 'desktop';

    void fetch(`${API_URL}/api/v1/public/views`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        tourId,
        sessionId: randomUUID(),
        device,
        referrer,
      }),
      cache: 'no-store',
    }).catch(() => undefined);
  } catch {
    // analytics is best-effort
  }
}
