'use server';

import { revalidatePath } from 'next/cache';
import { one, q } from '@/lib/db';
import { requireUser } from '@/lib/auth';
import { getMessages } from '@/lib/i18n-server';
import { emailConfigured, sendPasswordResetCode } from '@/lib/email';
import { checkResetCode, clearResets, consumeReset, createResetRequest, normalizeCode } from '@/lib/password-resets';

export type ProfileState = { ok?: boolean; error?: string; emailReady?: boolean } | null;

const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

export async function updatePartnerProfileAction(_prev: ProfileState, formData: FormData): Promise<ProfileState> {
  const user = await requireUser();
  const { m } = await getMessages();
  if (!user.partnerId) return { error: m.common.error };

  const email = String(formData.get('email') || '').trim().toLowerCase();
  const facebook = String(formData.get('facebook') || '').trim().slice(0, 200);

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

  await q('update partners set email = $1, facebook = $2 where id = $3', [nextEmail, nextFacebook, user.partnerId]);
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
  return { ok: true };
}
