'use server';

import { revalidatePath } from 'next/cache';
import { one, q } from '@/lib/db';
import { hashPassword, requireAdmin } from '@/lib/auth';
import { getMessages } from '@/lib/i18n-server';

export type TeamFormState = { ok?: boolean; error?: string } | null;

export async function createAdminAction(_prev: TeamFormState, formData: FormData): Promise<TeamFormState> {
  await requireAdmin();
  const { m } = await getMessages();

  const name = String(formData.get('name') || '').trim().slice(0, 80);
  const email = String(formData.get('email') || '').trim().toLowerCase();
  const password = String(formData.get('password') || '');

  if (name.length < 2) return { error: m.lead.errName };
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return { error: m.common.errEmail };
  if (password.length < 8) return { error: m.setup.passwordHint };

  try {
    await one('insert into users (email, password_hash, name, role) values ($1, $2, $3, $4) returning id', [
      email,
      hashPassword(password),
      name,
      'admin',
    ]);
  } catch {
    return { error: m.common.errEmailTaken };
  }

  revalidatePath('/dashboard/team');
  return { ok: true };
}

export async function toggleUserAction(formData: FormData): Promise<void> {
  const me = await requireAdmin();
  const id = String(formData.get('id') || '');
  if (!id || id === me.id) return;
  await q('update users set active = not active where id = $1', [id]);
  revalidatePath('/dashboard/team');
}
