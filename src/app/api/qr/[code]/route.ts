import { headers } from 'next/headers';
import QRCode from 'qrcode';

export const dynamic = 'force-dynamic';

export async function GET(_request: Request, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;

  const bag = await headers();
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
      'cache-control': 'public, max-age=86400, stale-while-revalidate=604800',
    },
  });
}
