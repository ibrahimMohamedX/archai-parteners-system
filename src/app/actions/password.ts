'use server';

import { redirect } from 'next/navigation';
import { one } from '@/lib/db';
import { getMessages } from '@/lib/i18n-server';
import { emailConfigured, sendPasswordResetCode } from '@/lib/email';
import { checkResetCode, consumeReset, createResetRequest, normalizeCode } from '@/lib/password-resets';
import { rateLimit } from '@/lib/rate-limit';

export type RequestState = { ok?: boolean; error?: string; emailConfigured?: boolean } | null;
export type ResetState = { error?: string } | null;

const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

export async function requestResetAction(_prev: RequestState, formData: FormData): Promise<RequestState> {
  const { m } = await getMessages();
  const email = String(formData.get('email') || '').trim().toLowerCase();
  if (!EMAIL_RE.test(email)) return { error: m.common.errEmail };
  if (!rateLimit(`reset:${email}`, 5)) return { error: m.reset.errRate };

  const user = await one<{ id: string; name: string; active: boolean }>(
    'select id, name, active from users where lower(email) = $1',
    [email]
  );

  // Tell the truth: an address with no account gets a clear answer and no mail.
  if (!user || !user.active) return { error: m.reset.errNoAccount };

  const canEmail = emailConfigured();
  if (user && user.active) {
    const code = await createResetRequest(user.id, false);
    if (canEmail) {
      const sent = await sendPasswordResetCode({ to: email, name: user.name, code });
      if (sent.ok) {
        const { q } = await import('@/lib/db');
        await q('update password_resets set delivered = true where user_id = $1 and consumed_at is null', [user.id]);
      }
    }
  }

  // Same answer either way, so the form cannot be used to discover accounts.
  return { ok: true, emailConfigured: canEmail };
}

export async function resetPasswordAction(_prev: ResetState, formData: FormData): Promise<ResetState> {
  const { m } = await getMessages();
  const email = String(formData.get('email') || '').trim().toLowerCase();
  const code = normalizeCode(String(formData.get('code') || ''));
  const password = String(formData.get('password') || '');

  if (!EMAIL_RE.test(email)) return { error: m.common.errEmail };
  if (!/^\d{6}$/.test(code)) return { error: m.reset.errCode };
  if (password.length < 8) return { error: m.setup.passwordHint };

  const user = await one<{ id: string }>('select id from users where lower(email) = $1 and active = true', [email]);
  if (!user) return { error: m.reset.errCode };

  const check = await checkResetCode(user.id, code);
  if (!check.ok) {
    if (check.reason === 'expired') return { error: m.reset.errExpired };
    if (check.reason === 'attempts') return { error: m.reset.errAttempts };
    return { error: m.reset.errCode };
  }

  await consumeReset(check.id, password, user.id);
  redirect('/login?reset=1');
}
