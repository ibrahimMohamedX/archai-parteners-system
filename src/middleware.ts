import { NextResponse, type NextRequest } from 'next/server';

/**
 * The referral page is public and scraped. Next cannot set a status from a page,
 * so the count happens here and the answer is a real 429.
 */
export const config = { matcher: ['/r/:path*'] };

const LIMIT = 25;
const WINDOW_SECONDS = 600;

function blocked(retryAfter: number) {
  const body = `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>طلبات كتير</title></head>
<body style="font-family:system-ui,'Segoe UI',sans-serif;padding:56px 24px;text-align:center;line-height:1.7;color:#14161d;background:#f6f6fa">
<h1 style="font-size:24px;margin:0 0 10px">طلبات كتير</h1>
<p style="margin:0;color:#4a5164">جرّب تاني بعد شوية، أو كلم فريق أراكي على واتساب.</p>
</body></html>`;
  return new NextResponse(body, {
    status: 429,
    headers: {
      'content-type': 'text/html; charset=utf-8',
      'retry-after': String(retryAfter),
      'cache-control': 'no-store',
    },
  });
}

export async function middleware(request: NextRequest) {
  const ip = (request.headers.get('x-forwarded-for') || '').split(',')[0].trim() || 'local';
  try {
    const response = await fetch(new URL('/api/rate/check', request.nextUrl.origin), {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-rate-check': 'archai-partners' },
      body: JSON.stringify({ key: `r:${ip}`, limit: LIMIT, window: WINDOW_SECONDS }),
      cache: 'no-store',
    });
    if (response.ok) {
      const data = (await response.json()) as { allowed?: boolean; retryAfter?: number };
      if (data.allowed === false) return blocked(data.retryAfter ?? WINDOW_SECONDS);
    }
  } catch {
    // A throttle that cannot reach its counter must not take the page down.
  }
  return NextResponse.next();
}
