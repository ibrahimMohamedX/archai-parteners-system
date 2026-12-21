'use server';

import { redirect } from 'next/navigation';
import { headers } from 'next/headers';
import { one, q } from '@/lib/db';
import { getMessages } from '@/lib/i18n-server';
import { emailConfigured, sendPasswordResetCode } from '@/lib/email';
import { checkResetCode, consumeReset, createResetRequest, normalizeCode } from '@/lib/password-resets';
import { hit } from '@/lib/throttle';

export type RequestState = { ok?: boolean; error?: string; emailConfigured?: boolean } | null;
export type ResetState = { error?: string } | null;

const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

/** Roughly evens out the two paths, so a fast answer does not mean "no account". */
function settle(started: number): Promise<void> {
  // A registered address waits for an email send (~1.3s); an unknown one does not.
  const minimum = 1400;
  const elapsed = Date.now() - started;
  return elapsed >= minimum ? Promise.resolve() : new Promise((r) => setTimeout(r, minimum - elapsed));
}

export async function requestResetAction(_prev: RequestState, formData: FormData): Promise<RequestState> {
  const started = Date.now();
  const { m } = await getMessages();
  const email = String(formData.get('email') || '').trim().toLowerCase();
  if (!EMAIL_RE.test(email)) return { error: m.common.errEmail };

  const bag = await headers();
  const ip = (bag.get('x-forwarded-for') || '').split(',')[0].trim() || 'local';
  // Counters live in the database: serverless instances do not share memory.
  const perEmail = await hit(`reset:${email}`, 10, 900, 0);
  const perIp = await hit(`reset-ip:${ip}`, 20, 900, 0);
  if (!perEmail.allowed || !perIp.allowed) return { error: m.reset.errRate };
  // A mailbox gets at most three recovery emails an hour. Past that the form still
  // says the same neutral thing, but nothing is created and nothing is sent.
  const maySend = await hit(`reset-send:${email}`, 3, 3600, 0);

  const user = await one<{ id: string; name: string; active: boolean }>(
    'select id, name, active from users where lower(email) = $1',
    [email]
  );

  const canEmail = emailConfigured();
  if (user && user.active && maySend.allowed) {
    const code = await createResetRequest(user.id, false);
    if (canEmail) {
      const sent = await sendPasswordResetCode({ to: email, name: user.name, code });
      if (sent.ok) {
        await q('update password_resets set delivered = true where user_id = $1 and consumed_at is null', [user.id]);
      }
    }
  }

  // One answer either way: the form cannot be used to discover accounts.
  await settle(started);
  return { ok: true, emailConfigured: canEmail };
}

export async function resetPasswordAction(_prev: ResetState, formData: FormData): Promise<ResetState> {
  const started = Date.now();
  const { m } = await getMessages();
  const email = String(formData.get('email') || '').trim().toLowerCase();
  const code = normalizeCode(String(formData.get('code') || ''));
  const password = String(formData.get('password') || '');

  if (!EMAIL_RE.test(email)) return { error: m.common.errEmail };
  if (!/^\d{6}$/.test(code)) return { error: m.reset.errCode };
  if (password.length < 8) return { error: m.setup.passwordHint };

  const bag = await headers();
  const ip = (bag.get('x-forwarded-for') || '').split(',')[0].trim() || 'local';
  const perIp = await hit(`reset-try-ip:${ip}`, 25, 900, 0);
  const perEmail = await hit(`reset-try:${email}`, 10, 900, 0);
  if (!perIp.allowed || !perEmail.allowed) return { error: m.reset.errRate };

  const user = await one<{ id: string }>('select id from users where lower(email) = $1 and active = true', [email]);
  if (!user) {
    await settle(started);
    return { error: m.reset.errCode };
  }

  const check = await checkResetCode(user.id, code);
  if (!check.ok) {
    await settle(started);
    // One neutral line for a wrong, expired or exhausted code.
    return { error: m.reset.errCode };
  }

  await consumeReset(check.id, password, user.id);
  redirect('/login?reset=1');
}
