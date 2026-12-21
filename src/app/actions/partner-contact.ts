'use server';

import { revalidatePath } from 'next/cache';
import { one, q } from '@/lib/db';
import { requireAdmin } from '@/lib/auth';
import { getMessages } from '@/lib/i18n-server';
import { emailConfigured, sendEmailChangeCode } from '@/lib/email';
import { cancelEmailChange, checkEmailChangeCode, consumeEmailChange, createEmailChange } from '@/lib/contact-changes';
import { findDuplicate } from '@/lib/dedupe';

export type ContactState = { ok?: boolean; error?: string; sentTo?: string } | null;

const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

function revalidatePartner(partnerId: string) {
  revalidatePath(`/dashboard/partners/${partnerId}`);
  revalidatePath('/dashboard/partners');
  revalidatePath('/dashboard/profile');
}

/** Admin opens an email change: the new address gets a code and nothing changes until it comes back. */
export async function requestEmailChangeAction(_prev: ContactState, formData: FormData): Promise<ContactState> {
  await requireAdmin();
  const { m } = await getMessages();
  const partnerId = String(formData.get('partnerId') || '');
  const email = String(formData.get('email') || '').trim().toLowerCase();

  if (!partnerId) return { error: m.common.error };
  if (!EMAIL_RE.test(email)) return { error: m.common.errEmail };

  const partner = await one<{ email: string | null }>('select email from partners where id = $1', [partnerId]);
  if (!partner) return { error: m.common.error };
  if (partner.email && partner.email.toLowerCase() === email) return { error: m.partnerContact.errSame };

  const taken = await one<{ id: string }>('select id from users where lower(email) = $1', [email]);
  if (taken) return { error: m.common.errEmailTaken };

  if (!emailConfigured()) return { error: m.partnerContact.errNotConfigured };

  const code = await createEmailChange(partnerId, email);
  const sent = await sendEmailChangeCode({ to: email, name: m.brand.name, code });
  if (!sent.ok) {
    await cancelEmailChange(partnerId);
    return { error: sent.reason === 'not_configured' ? m.partnerContact.errNotConfigured : m.partnerContact.errSend };
  }

  revalidatePartner(partnerId);
  return { ok: true, sentTo: email };
}

/** Admin types the code that went to the new address; only then does the email change. */
export async function confirmEmailChangeAction(_prev: ContactState, formData: FormData): Promise<ContactState> {
  await requireAdmin();
  const { m } = await getMessages();
  const partnerId = String(formData.get('partnerId') || '');
  const code = String(formData.get('code') || '').trim();

  if (!partnerId) return { error: m.common.error };
  if (!/^\d{6}$/.test(code)) return { error: m.partnerContact.errCode };

  const check = await checkEmailChangeCode(partnerId, code);
  if (!check.ok) {
    if (check.reason === 'expired') return { error: m.partnerContact.errExpired };
    if (check.reason === 'attempts') return { error: m.partnerContact.errAttempts };
    return { error: m.partnerContact.errCode };
  }

  const taken = await one<{ id: string }>('select id from users where lower(email) = $1 and partner_id is distinct from $2', [
    check.newEmail,
    partnerId,
  ]);
  if (taken) {
    await cancelEmailChange(partnerId);
    return { error: m.common.errEmailTaken };
  }

  await q('update partners set email = $1 where id = $2', [check.newEmail, partnerId]);
  await q("update users set email = $1 where partner_id = $2 and role = 'partner'", [check.newEmail, partnerId]);
  await consumeEmailChange(check.id);

  revalidatePartner(partnerId);
  return { ok: true, sentTo: check.newEmail };
}

export async function cancelEmailChangeAction(_prev: ContactState, formData: FormData): Promise<ContactState> {
  await requireAdmin();
  const { m } = await getMessages();
  const partnerId = String(formData.get('partnerId') || '');
  if (!partnerId) return { error: m.common.error };
  await cancelEmailChange(partnerId);
  revalidatePartner(partnerId);
  return { ok: true };
}

/** Facebook is a public link, so the admin can set or replace it directly. */
export async function updateFacebookAction(_prev: ContactState, formData: FormData): Promise<ContactState> {
  await requireAdmin();
  const { m } = await getMessages();
  const partnerId = String(formData.get('partnerId') || '');
  const facebook = String(formData.get('facebook') || '').trim().slice(0, 200);

  if (!partnerId) return { error: m.common.error };
  if (facebook && !/^https?:\/\//i.test(facebook)) return { error: m.apply.errFacebook };

  const duplicate = await findDuplicate({ facebook, excludePartnerId: partnerId });
  if (duplicate === 'facebook') return { error: m.common.errFacebookDup };

  await q('update partners set facebook = $1 where id = $2', [facebook || null, partnerId]);
  revalidatePartner(partnerId);
  return { ok: true };
}
