'use server';

import { revalidatePath } from 'next/cache';
import { one, q } from '@/lib/db';
import { createSession, requireUser } from '@/lib/auth';
import { getMessages } from '@/lib/i18n-server';
import { emailConfigured, sendPasswordResetCode } from '@/lib/email';
import { checkResetCode, clearResets, consumeReset, createResetRequest, normalizeCode } from '@/lib/password-resets';
import { findDuplicate } from '@/lib/dedupe';

export type ProfileState = { ok?: boolean; error?: string; emailReady?: boolean } | null;

const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

export async function updatePartnerProfileAction(_prev: ProfileState, formData: FormData): Promise<ProfileState> {
  const user = await requireUser();
  const { m } = await getMessages();
  if (!user.partnerId) return { error: m.common.error };

  const email = String(formData.get('email') || '').trim().toLowerCase();
  const facebook = String(formData.get('facebook') || '').trim().slice(0, 200);
  const faculty = String(formData.get('faculty') || '').trim().slice(0, 120);
  const university = String(formData.get('university') || '').trim().slice(0, 120);

  if (email && !EMAIL_RE.test(email)) return { error: m.common.errEmail };
  if (facebook && !/^https?:\/\//i.test(facebook)) return { error: m.apply.errFacebook };

  const partner = await one<{ email: string | null; facebook: string | null }>(
    'select email, facebook from partners where id = $1',
    [user.partnerId]
  );
  if (!partner) return { error: m.common.error };

  // Only the fields the partner has not filled yet can be set here.
  if (partner.email && email && email !== partner.email) return { error: m.profile.errLocked };
  if (partner.facebook && facebook && facebook !== partner.facebook) return { error: m.profile.errLocked };

  const nextEmail = partner.email || email || null;
  const nextFacebook = partner.facebook || facebook || null;

  const duplicate = await findDuplicate({
    email: nextEmail === partner.email ? null : nextEmail,
    facebook: nextFacebook === partner.facebook ? null : nextFacebook,
    excludePartnerId: user.partnerId,
  });
  if (duplicate === 'email') return { error: m.common.errEmailDup };
  if (duplicate === 'facebook') return { error: m.common.errFacebookDup };

  await q('update partners set email = $1, facebook = $2, faculty = $3, university = $4 where id = $5', [
    nextEmail,
    nextFacebook,
    faculty || null,
    university || null,
    user.partnerId,
  ]);
  if (email && !partner.email) {
    await q('update users set email = $1 where id = $2', [email, user.id]);
  }

  revalidatePath('/dashboard/profile');
  return { ok: true };
}

export async function requestProfilePasswordCodeAction(_prev: ProfileState, _formData: FormData): Promise<ProfileState> {
  const user = await requireUser();
  const { m } = await getMessages();
  const canEmail = emailConfigured();

  const row = await one<{ email: string }>('select email from users where id = $1', [user.id]);
  if (!row?.email) return { error: m.common.error };

  const code = await createResetRequest(user.id, false);
  if (!canEmail) return { error: m.reset.notConfiguredNote, emailReady: false };

  const sent = await sendPasswordResetCode({ to: row.email, name: user.name, code });
  if (!sent.ok) {
    return { error: sent.reason === 'not_configured' ? m.reset.notConfiguredNote : m.reset.errSend, emailReady: canEmail };
  }
  return { ok: true, emailReady: true };
}

export async function changePasswordWithCodeAction(_prev: ProfileState, formData: FormData): Promise<ProfileState> {
  const user = await requireUser();
  const { m } = await getMessages();

  const code = normalizeCode(String(formData.get('code') || ''));
  const password = String(formData.get('password') || '');
  if (!/^\d{6}$/.test(code)) return { error: m.reset.errCode };
  if (password.length < 8) return { error: m.setup.passwordHint };

  const check = await checkResetCode(user.id, code);
  if (!check.ok) {
    if (check.reason === 'expired') return { error: m.reset.errExpired };
    if (check.reason === 'attempts') return { error: m.reset.errAttempts };
    return { error: m.reset.errCode };
  }

  await consumeReset(check.id, password, user.id);
  await clearResets(user.id);
  // Their own cookie was just retired; hand them a fresh one so they stay signed in.
  await createSession(user.id);
  return { ok: true };
}

/** The admin's own profile: the same details a partner keeps, on the user row. */
export async function updateAdminProfileAction(_prev: ProfileState, formData: FormData): Promise<ProfileState> {
  const user = await requireUser();
  const { m } = await getMessages();
  if (user.partnerId) return { error: m.common.error };

  const name = String(formData.get('name') || '').trim().slice(0, 120);
  const phone = String(formData.get('phone') || '').trim().slice(0, 40);
  const facebook = String(formData.get('facebook') || '').trim().slice(0, 200);
  const faculty = String(formData.get('faculty') || '').trim().slice(0, 120);
  const university = String(formData.get('university') || '').trim().slice(0, 120);

  if (name.length < 2) return { error: m.setup.title };
  if (facebook && !/^https?:\/\//i.test(facebook)) return { error: m.apply.errFacebook };

  await q('update users set name = $1, phone = $2, facebook = $3, faculty = $4, university = $5 where id = $6', [
    name,
    phone || null,
    facebook || null,
    faculty || null,
    university || null,
    user.id,
  ]);
  revalidatePath('/dashboard/profile');
  return { ok: true };
}
