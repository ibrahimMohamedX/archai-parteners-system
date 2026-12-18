import { headers } from 'next/headers';

export async function siteOrigin(): Promise<string> {
  const fromEnv = (process.env.NEXT_PUBLIC_SITE_URL || '').replace(/\/$/, '');
  if (fromEnv) return fromEnv;

  const bag = await headers();
  const host = bag.get('host') || 'localhost:3000';
  const proto = bag.get('x-forwarded-proto') || (host.startsWith('localhost') || host.startsWith('127.0.0.1') ? 'http' : 'https');
  return `${proto}://${host}`;
}
