import { NextResponse } from 'next/server';

const API_URL =
  process.env.NEXT_PUBLIC_API_URL ?? process.env.API_URL ?? 'http://localhost:4000';

export async function POST(request: Request): Promise<Response> {
  const body = await request.text();
  const apiResponse = await fetch(`${API_URL}/api/v1/tenants`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body,
  });

  const text = await apiResponse.text();
  const response = new NextResponse(text, {
    status: apiResponse.status,
    headers: {
      'content-type': apiResponse.headers.get('content-type') ?? 'application/json',
    },
  });
  // Forward Set-Cookie headers from the api so Better Auth's session cookie
  // lands in the browser (autoSignIn after signup).
  for (const [key, value] of apiResponse.headers.entries()) {
    if (key.toLowerCase() === 'set-cookie') {
      response.headers.append('set-cookie', value);
    }
  }
  return response;
}
