'use server';

import { redirect } from 'next/navigation';
import { one } from '@/lib/db';
import { createSession, destroySession, hashPassword, verifyPassword } from '@/lib/auth';
import { getMessages } from '@/lib/i18n-server';
import { countUsers, findPartnerUserByCode, findPartnerUserByPhone } from '@/lib/queries';
import { clear as clearThrottle, hit } from '@/lib/throttle';
import { headers } from 'next/headers';

export type AuthState = { error?: string } | null;

export async function loginAction(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const { m } = await getMessages();
  const identifier = String(formData.get('identifier') || formData.get('email') || '').trim();
  const password = String(formData.get('password') || '');

  if (!identifier || !password) return { error: m.login.invalid };

  // Slow down password guessing: a few tries per identifier and per address.
  const bag = await headers();
  const ip = (bag.get('x-forwarded-for') || '').split(',')[0].trim() || 'local';
  // Counters live in the database, so they hold across serverless instances.
  const perIdentifier = await hit(`login:${identifier.toLowerCase()}`, 5, 900, 900);
  const perIp = await hit(`login-ip:${ip}`, 25, 900, 0);
  if (!perIdentifier.allowed || !perIp.allowed) return { error: m.login.tooMany };

  type LoginRow = { id: string; password_hash: string; active: boolean };
  const byEmail = (value: string) =>
    one<LoginRow>('select id, password_hash, active from users where lower(email) = $1', [value.toLowerCase()]);

  let user: LoginRow | null = null;

  if (identifier.includes('@')) {
    user = await byEmail(identifier);
    // A partner who filled in a real email on the profile page keeps their
    // original <code>@archai.partners sign-in working.
    if (!user && identifier.toLowerCase().endsWith('@archai.partners')) {
      user = await findPartnerUserByCode(identifier.split('@')[0]);
    }
  } else {
    const digits = identifier.replace(/[^0-9]/g, '');
    const tail = digits.slice(-9);
    if (tail.length === 9) user = await findPartnerUserByPhone(tail);
    if (!user) user = await byEmail(identifier);
  }

  if (!user || !verifyPassword(password, user.password_hash)) return { error: m.login.invalid };
  if (!user.active) return { error: m.login.inactive };

  await clearThrottle(`login:${identifier.toLowerCase()}`);
  await createSession(user.id);
  redirect('/dashboard');
}

export async function setupAction(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const { m } = await getMessages();
  const existing = await countUsers();
  if (existing > 0) return { error: m.setup.exists };

  const name = String(formData.get('name') || '').trim();
  const email = String(formData.get('email') || '').trim().toLowerCase();
  const password = String(formData.get('password') || '');

  if (name.length < 2) return { error: m.setup.title };
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return { error: m.login.email };
  if (password.length < 8) return { error: m.setup.passwordHint };

  const created = await one<{ id: string }>(
    'insert into users (email, password_hash, name, role) values ($1, $2, $3, $4) returning id',
    [email, hashPassword(password), name, 'admin']
  );

  if (!created) return { error: m.common.error };

  await createSession(created.id);
  redirect('/dashboard');
}

export async function logoutAction(): Promise<void> {
  await destroySession();
  redirect('/login');
}
