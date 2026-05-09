import 'server-only';

const API_URL =
  process.env.NEXT_PUBLIC_API_URL ?? process.env.API_URL ?? 'http://localhost:4000';

/**
 * Fetch a public (no-auth) endpoint from the backend with sensible caching.
 * Useful for marketing pages: pricing, vertical landing copy, etc.
 */
export async function publicFetch<T>(
  path: string,
  opts: { revalidateSeconds?: number } = {},
): Promise<T> {
  const response = await fetch(`${API_URL}${path}`, {
    next: { revalidate: opts.revalidateSeconds ?? 600 },
  });
  if (!response.ok) {
    throw new Error(`api ${response.status} ${path}`);
  }
  return (await response.json()) as T;
}
