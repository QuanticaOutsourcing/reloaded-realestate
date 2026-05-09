import 'server-only';
import { cookies, headers } from 'next/headers';

const API_URL =
  process.env.NEXT_PUBLIC_API_URL ?? process.env.API_URL ?? 'http://localhost:4000';

export interface ApiError extends Error {
  status: number;
  body?: unknown;
}

/**
 * Fetch the apps/api with the current request's cookies forwarded — so the
 * Better Auth session cookie reaches the api and authenticates the call.
 */
export async function apiFetch<T = unknown>(
  path: string,
  init: RequestInit & { json?: unknown } = {},
): Promise<T> {
  const cookieStore = await cookies();
  const cookieHeader = cookieStore
    .getAll()
    .map((c) => `${c.name}=${c.value}`)
    .join('; ');

  const reqHeaders: Record<string, string> = {
    ...(init.headers as Record<string, string> | undefined),
    cookie: cookieHeader,
  };

  let body: BodyInit | undefined;
  if (init.json !== undefined) {
    reqHeaders['content-type'] = 'application/json';
    body = JSON.stringify(init.json);
  } else if (init.body !== undefined) {
    body = init.body as BodyInit;
  }

  const response = await fetch(`${API_URL}${path}`, {
    ...init,
    headers: reqHeaders,
    body,
    cache: 'no-store',
  });

  const text = await response.text();
  const parsed = text ? safeJsonParse(text) : undefined;

  if (!response.ok) {
    const err: ApiError = Object.assign(new Error(`api ${response.status} ${path}`), {
      status: response.status,
      body: parsed,
    });
    throw err;
  }

  return parsed as T;
}

function safeJsonParse(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

export async function getOrigin(): Promise<string> {
  const h = await headers();
  const host = h.get('x-forwarded-host') ?? h.get('host');
  const proto = h.get('x-forwarded-proto') ?? 'http';
  return `${proto}://${host ?? 'localhost:3000'}`;
}
