import { headers } from 'next/headers';

/**
 * The public origin for partner links and QR codes.
 *
 * The request host wins, so links always match the domain the admin is actually
 * using (production, a preview deployment, or localhost). NEXT_PUBLIC_SITE_URL /
 * NEXT_PUBLIC_BASE_URL are only a fallback for places without a request.
 */
export async function siteOrigin(): Promise<string> {
  const bag = await headers();
  const forwardedHost = (bag.get('x-forwarded-host') || '').split(',')[0].trim();
  const host = forwardedHost || (bag.get('host') || '').trim();

  if (host) {
    const forwardedProto = (bag.get('x-forwarded-proto') || '').split(',')[0].trim();
    const isLocal = /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/i.test(host);
    const proto = forwardedProto || (isLocal ? 'http' : 'https');
    return `${proto}://${host}`;
  }

  const fromEnv = (process.env.NEXT_PUBLIC_SITE_URL || process.env.NEXT_PUBLIC_BASE_URL || '').replace(/\/$/, '');
  if (fromEnv) return fromEnv;

  return 'http://localhost:3000';
}
