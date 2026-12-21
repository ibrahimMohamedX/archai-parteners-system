'use server';

import { revalidatePath } from 'next/cache';
import { one, q } from '@/lib/db';
import { bumpSessionVersion, hashPassword, requireAdmin } from '@/lib/auth';
import { countAdmins } from '@/lib/queries';
import { tempPassword } from '@/lib/codes';
import { clearResets } from '@/lib/password-resets';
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

export type AdminEditState = { ok?: boolean; error?: string } | null;
export type AdminResetState = { ok?: boolean; error?: string; password?: string } | null;

export async function updateAdminAction(_prev: AdminEditState, formData: FormData): Promise<AdminEditState> {
  await requireAdmin();
  const { m } = await getMessages();

  const id = String(formData.get('id') || '');
  const name = String(formData.get('name') || '').trim().slice(0, 80);
  const email = String(formData.get('email') || '').trim().toLowerCase();

  if (!id) return { error: m.common.error };
  if (name.length < 2) return { error: m.lead.errName };
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return { error: m.common.errEmail };

  try {
    await q("update users set name = $1, email = $2 where id = $3 and role = 'admin'", [name, email, id]);
  } catch {
    return { error: m.common.errEmailTaken };
  }

  revalidatePath('/dashboard/team');
  return { ok: true };
}

export async function resetAdminPasswordAction(_prev: AdminResetState, formData: FormData): Promise<AdminResetState> {
  await requireAdmin();
  const { m } = await getMessages();

  const id = String(formData.get('id') || '');
  if (!id) return { error: m.common.error };

  const password = tempPassword();
  const updated = await one<{ id: string }>(
    "update users set password_hash = $1 where id = $2 and role = 'admin' returning id",
    [hashPassword(password), id]
  );
  if (!updated) return { error: m.common.error };
  await bumpSessionVersion(updated.id);

  revalidatePath('/dashboard/team');
  return { ok: true, password };
}

export async function fulfilResetRequestAction(
  _prev: { ok?: boolean; error?: string; password?: string } | null,
  formData: FormData
): Promise<{ ok?: boolean; error?: string; password?: string }> {
  await requireAdmin();
  const userId = String(formData.get('user_id') || '');
  if (!userId) return { error: 'missing' };
  const password = tempPassword();
  const updated = await one<{ id: string }>('update users set password_hash = $1 where id = $2 returning id', [
    hashPassword(password),
    userId,
  ]);
  if (!updated) return { error: 'missing' };
  // Fulfilling a reset request is a password change: retire the old sessions too.
  await bumpSessionVersion(userId);
  await clearResets(userId);
  // No revalidate here: it would remount the row and hide the password we just minted.
  return { ok: true, password };
}

export async function deleteAdminAction(formData: FormData): Promise<void> {
  const me = await requireAdmin();
  const id = String(formData.get('id') || '');
  if (!id || id === me.id) return;
  const total = await countAdmins();
  if (total <= 1) return;
  await q("delete from users where id = $1 and role = 'admin'", [id]);
  revalidatePath('/dashboard/team');
}
