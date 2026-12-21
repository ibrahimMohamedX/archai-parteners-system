'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { one, q } from '@/lib/db';
import { bumpSessionVersion, hashPassword, requireAdmin } from '@/lib/auth';
import { getMessages } from '@/lib/i18n-server';
import { tempPassword, uniqueCode } from '@/lib/codes';
import { findDuplicate } from '@/lib/dedupe';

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

  const duplicate = await findDuplicate({ email, phone });
  if (duplicate === 'email') return { error: m.common.errEmailDup };
  if (duplicate === 'phone') return { error: m.common.errPhoneDup };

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
  // Deleting a partner cascades to their leads and deals, so it is refused while
  // anything is attached. Pausing keeps the history and cuts off their link.
  const attached = await one<{ leads: number; projects: number }>(
    `select (select count(*)::int from leads where partner_id = $1) as leads,
            (select count(*)::int from projects where partner_id = $1) as projects`,
    [id]
  );
  if ((attached?.leads ?? 0) > 0 || (attached?.projects ?? 0) > 0) {
    redirect('/dashboard/partners?blocked=delete');
  }
  await q('delete from partners where id = $1', [id]);
  revalidatePath('/dashboard/partners');
  revalidatePath('/dashboard');
  redirect('/dashboard/partners?deleted=1');
}

export type PartnerEditState = { ok?: boolean; error?: string } | null;
export type ResetState = { ok?: boolean; error?: string; password?: string } | null;

export async function updatePartnerAction(_prev: PartnerEditState, formData: FormData): Promise<PartnerEditState> {
  await requireAdmin();
  const { m } = await getMessages();

  const id = String(formData.get('id') || '');
  const name = String(formData.get('name') || '').trim().slice(0, 80);
  const phone = String(formData.get('phone') || '').trim().slice(0, 30);
  const email = String(formData.get('email') || '').trim().toLowerCase();

  if (!id) return { error: m.common.error };
  if (name.length < 2) return { error: m.lead.errName };
  if (email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return { error: m.common.errEmail };

  const duplicate = await findDuplicate({ email, phone, excludePartnerId: id });
  if (duplicate === 'email') return { error: m.common.errEmailDup };
  if (duplicate === 'phone') return { error: m.common.errPhoneDup };

  try {
    await q('update partners set name = $1, phone = $2, email = $3 where id = $4', [name, phone, email || null, id]);
    if (email) {
      await q('update users set name = $1, email = $2 where partner_id = $3', [name, email, id]);
    } else {
      await q('update users set name = $1 where partner_id = $2', [name, id]);
    }
  } catch {
    return { error: m.common.errEmailTaken };
  }

  revalidatePath('/dashboard/partners');
  revalidatePath(`/dashboard/partners/${id}`);
  revalidatePath('/dashboard');
  return { ok: true };
}

export async function resetPartnerPasswordAction(_prev: ResetState, formData: FormData): Promise<ResetState> {
  await requireAdmin();
  const { m } = await getMessages();

  const id = String(formData.get('id') || '');
  if (!id) return { error: m.common.error };

  const password = tempPassword();
  const updated = await one<{ id: string }>('update users set password_hash = $1 where partner_id = $2 returning id', [
    hashPassword(password),
    id,
  ]);
  if (!updated) return { error: m.common.error };
  // A new password must also kill every session the old one opened.
  await bumpSessionVersion(updated.id);

  revalidatePath('/dashboard/partners');
  revalidatePath(`/dashboard/partners/${id}`);
  return { ok: true, password };
}

/** Issues a new referral code. The old link and QR stop working at once. */
export async function rotatePartnerCodeAction(formData: FormData): Promise<void> {
  await requireAdmin();
  const id = String(formData.get('id') || '');
  if (!id) return;

  const partner = await one<{ id: string; name: string; code: string }>(
    'select id, name, code from partners where id = $1',
    [id]
  );
  if (!partner) return;

  const code = await uniqueCode(partner.name);
  await q('update partners set code = $1 where id = $2', [code, partner.id]);
  // A partner who never set an email signs in with <code>@archai.partners; keep it matching.
  await q(
    `update users set email = $1
      where partner_id = $2 and lower(email) = lower($3)`,
    [`${code}@archai.partners`, partner.id, `${partner.code}@archai.partners`]
  );

  revalidatePath('/dashboard/partners');
  revalidatePath(`/dashboard/partners/${id}`);
  revalidatePath('/dashboard');
}

/** The admin decides, per partner, whether that partner may change their own password. */
export async function togglePartnerPasswordChangeAction(formData: FormData): Promise<void> {
  await requireAdmin();
  const id = String(formData.get('id') || '');
  if (!id) return;
  await q('update partners set password_change_allowed = not password_change_allowed where id = $1', [id]);
  revalidatePath(`/dashboard/partners/${id}`);
  revalidatePath('/dashboard/profile');
}
