import { headers } from 'next/headers';
import QRCode from 'qrcode';
import { getSessionUser } from '@/lib/auth';
import { one } from '@/lib/db';
import { hit } from '@/lib/throttle';

export const dynamic = 'force-dynamic';

export async function GET(_request: Request, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;

  const bag = await headers();
  const ip = (bag.get('x-forwarded-for') || '').split(',')[0].trim() || 'local';

  // Only signed-in staff draw QR codes, and only for a code that exists.
  const user = await getSessionUser();
  if (!user) return new Response('Unauthorized', { status: 401 });
  const allowed = await hit(`qr:${ip}`, 120, 300, 0);
  if (!allowed.allowed) return new Response('Too many requests', { status: 429 });

  const known = await one<{ ok: number }>(
    `select 1 as ok from partners where lower(code) = lower($1)
     union all
     select 1 as ok from users where lower(code) = lower($1)
     limit 1`,
    [code]
  );
  if (!known) return new Response('Not found', { status: 404 });

  const forwardedHost = (bag.get('x-forwarded-host') || '').split(',')[0].trim();
  const host = forwardedHost || (bag.get('host') || '').trim();
  const forwardedProto = (bag.get('x-forwarded-proto') || '').split(',')[0].trim();
  const isLocal = /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/i.test(host);
  const fromEnv = (process.env.NEXT_PUBLIC_SITE_URL || process.env.NEXT_PUBLIC_BASE_URL || '').replace(/\/$/, '');
  const base = host ? `${forwardedProto || (isLocal ? 'http' : 'https')}://${host}` : fromEnv || 'http://localhost:3000';

  const png = await QRCode.toBuffer(`${base}/r/${code}`, {
    type: 'png',
    margin: 1,
    width: 256,
    errorCorrectionLevel: 'M',
    color: { dark: '#0a0b10ff', light: '#ffffffff' },
  });

  return new Response(new Uint8Array(png), {
    headers: {
      'content-type': 'image/png',
      // Never cache: a retired code must 404 the moment it is rotated out.
      'cache-control': 'private, no-store, max-age=0',
    },
  });
}
