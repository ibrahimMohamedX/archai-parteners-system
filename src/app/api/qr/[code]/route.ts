import { headers } from 'next/headers';
import QRCode from 'qrcode';

export const dynamic = 'force-dynamic';

export async function GET(_request: Request, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;

  const bag = await headers();
  const host = bag.get('host') || 'localhost:3000';
  const proto =
    bag.get('x-forwarded-proto') || (host.startsWith('localhost') || host.startsWith('127.0.0.1') ? 'http' : 'https');
  const base = (process.env.NEXT_PUBLIC_SITE_URL || `${proto}://${host}`).replace(/\/$/, '');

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
