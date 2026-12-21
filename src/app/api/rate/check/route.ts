import { hit } from '@/lib/throttle';

export const dynamic = 'force-dynamic';

/** Called by the middleware for /r/ links; counts the view and says yes or no. */
export async function POST(request: Request) {
  if (request.headers.get('x-rate-check') !== 'archai-partners') {
    return new Response(null, { status: 403 });
  }

  let body: { key?: string; limit?: number; window?: number } = {};
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return new Response(null, { status: 400 });
  }

  const key = String(body.key || '').slice(0, 120);
  if (!key) return new Response(null, { status: 400 });

  const limit = Math.min(Math.max(Number(body.limit) || 25, 1), 500);
  const windowSeconds = Math.min(Math.max(Number(body.window) || 600, 10), 86400);
  const result = await hit(key, limit, windowSeconds, 0);
  return Response.json({ allowed: result.allowed, retryAfter: windowSeconds });
}
