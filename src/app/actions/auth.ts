'use server';

import { redirect } from 'next/navigation';
import { one } from '@/lib/db';
import { createSession, destroySession, hashPassword, verifyPassword } from '@/lib/auth';
import { getMessages } from '@/lib/i18n-server';
import { countUsers } from '@/lib/queries';

export type AuthState = { error?: string } | null;

export async function loginAction(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const { m } = await getMessages();
  const email = String(formData.get('email') || '').trim().toLowerCase();
  const password = String(formData.get('password') || '');

  if (!email || !password) return { error: m.login.invalid };

  const user = await one<{ id: string; password_hash: string; active: boolean }>(
    'select id, password_hash, active from users where lower(email) = $1',
    [email]
  );

  if (!user || !verifyPassword(password, user.password_hash)) return { error: m.login.invalid };
  if (!user.active) return { error: m.login.inactive };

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
  redirect('/');
}
