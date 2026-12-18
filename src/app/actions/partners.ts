'use server';

import { revalidatePath } from 'next/cache';
import { one, q } from '@/lib/db';
import { hashPassword, requireAdmin } from '@/lib/auth';
import { getMessages } from '@/lib/i18n-server';
import { tempPassword, uniqueCode } from '@/lib/codes';

export type PartnerFormState = {
  ok?: boolean;
  error?: string;
  partner?: { id: string; name: string; code: string };
  loginEmail?: string | null;
  loginPassword?: string | null;
} | null;

export async function createPartnerAction(
  _prev: PartnerFormState,
  formData: FormData
): Promise<PartnerFormState> {
  await requireAdmin();
  const { m } = await getMessages();

  const name = String(formData.get('name') || '').trim().slice(0, 80);
  const phone = String(formData.get('phone') || '').trim().slice(0, 30);
  const email = String(formData.get('email') || '').trim().toLowerCase();
  const passwordInput = String(formData.get('password') || '');

  if (name.length < 2) return { error: m.lead.errName };
  if (email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return { error: m.common.errEmail };
  if (email && passwordInput && passwordInput.length < 8) return { error: m.setup.passwordHint };

  const code = await uniqueCode(name);

  let partner: { id: string; name: string; code: string } | null = null;
  try {
    partner = await one<{ id: string; name: string; code: string }>(
      'insert into partners (name, phone, email, code) values ($1, $2, $3, $4) returning id, name, code',
      [name, phone, email || null, code]
    );
  } catch {
    return { error: m.common.error };
  }
  if (!partner) return { error: m.common.error };

  // Every partner gets a login, so the admin can hand over credentials right away.
  const loginEmail = email || `${code}@archai.partners`;
  const loginPassword = passwordInput.length >= 8 ? passwordInput : tempPassword();

  try {
    await q('insert into users (email, password_hash, name, role, partner_id) values ($1, $2, $3, $4, $5)', [
      loginEmail,
      hashPassword(loginPassword),
      name,
      'partner',
      partner.id,
    ]);
  } catch {
    return { error: m.common.errEmailTaken, partner };
  }

  revalidatePath('/dashboard/partners');
  revalidatePath('/dashboard');

  return { ok: true, partner, loginEmail, loginPassword };
}

export async function togglePartnerAction(formData: FormData): Promise<void> {
  await requireAdmin();
  const id = String(formData.get('id') || '');
  if (!id) return;
  const partner = await one<{ active: boolean }>('update partners set active = not active where id = $1 returning active', [
    id,
  ]);
  if (partner) {
    await q('update users set active = $1 where partner_id = $2', [partner.active, id]);
  }
  revalidatePath('/dashboard/partners');
  revalidatePath('/dashboard');
}

export async function deletePartnerAction(formData: FormData): Promise<void> {
  await requireAdmin();
  const id = String(formData.get('id') || '');
  if (!id) return;
  const leads = await one<{ count: number }>('select count(*)::int as count from leads where partner_id = $1', [id]);
  if ((leads?.count ?? 0) > 0) return;
  await q('delete from partners where id = $1', [id]);
  revalidatePath('/dashboard/partners');
}
