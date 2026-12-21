import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { one } from './db';
import type { SessionUser } from './types';

const COOKIE = 'archai_session';
const MAX_AGE = 60 * 60 * 24 * 30;

function appSecret(): string {
  const fromEnv = (process.env.AUTH_SECRET || '').trim();
  if (fromEnv.length >= 16) return fromEnv;
  if (process.env.VERCEL) {
    throw new Error('AUTH_SECRET is not set. Add a long random value to the environment variables.');
  }
  const file = path.join(process.cwd(), '.data', 'secret');
  try {
    return fs.readFileSync(file, 'utf8').trim();
  } catch {
    const generated = crypto.randomBytes(32).toString('hex');
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, generated, { mode: 0o600 });
    return generated;
  }
}

function sign(value: string): string {
  return crypto.createHmac('sha256', appSecret()).update(value).digest('base64url');
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `scrypt:${salt}:${hash}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [scheme, salt, hash] = (stored || '').split(':');
  if (scheme !== 'scrypt' || !salt || !hash) return false;
  const candidate = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(hash, 'hex');
  if (candidate.length !== expected.length) return false;
  return crypto.timingSafeEqual(candidate, expected);
}

function makeToken(userId: string): string {
  const payload = Buffer.from(
    JSON.stringify({ u: userId, e: Math.floor(Date.now() / 1000) + MAX_AGE })
  ).toString('base64url');
  return `v1.${payload}.${sign(payload)}`;
}

function readToken(token: string | undefined): string | null {
  if (!token) return null;
  const parts = token.split('.');
  if (parts.length !== 3 || parts[0] !== 'v1') return null;
  const [, payload, mac] = parts;
  const expected = sign(payload);
  if (mac.length !== expected.length) return null;
  if (!crypto.timingSafeEqual(Buffer.from(mac), Buffer.from(expected))) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (!data?.u || typeof data.e !== 'number') return null;
    if (data.e < Math.floor(Date.now() / 1000)) return null;
    return String(data.u);
  } catch {
    return null;
  }
}

export async function createSession(userId: string): Promise<void> {
  const jar = await cookies();
  jar.set(COOKIE, makeToken(userId), {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: MAX_AGE,
  });
}

export async function destroySession(): Promise<void> {
  const jar = await cookies();
  jar.delete(COOKIE);
}

export async function getSessionUser(): Promise<SessionUser | null> {
  const jar = await cookies();
  const userId = readToken(jar.get(COOKIE)?.value);
  if (!userId) return null;
  const row = await one<{
    id: string;
    name: string;
    email: string;
    role: 'admin' | 'partner';
    partner_id: string | null;
    active: boolean;
  }>('select id, name, email, role, partner_id, active from users where id = $1', [userId]);
  if (!row || !row.active) return null;
  return { id: row.id, name: row.name, email: row.email, role: row.role, partnerId: row.partner_id };
}

export async function requireUser(): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) redirect('/login');
  // A partner session without a partner row would otherwise fall through to
  // "no filter" and read every partner's data. Send it back to the door.
  if (user.role === 'partner' && !user.partnerId) {
    await destroySession();
    redirect('/login');
  }
  return user;
}

export async function requireAdmin(): Promise<SessionUser> {
  const user = await requireUser();
  if (user.role !== 'admin') redirect('/dashboard');
  return user;
}
