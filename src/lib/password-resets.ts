import crypto from 'node:crypto';
import { one, q } from './db';
import { bumpSessionVersion, hashPassword } from './auth';

const CODE_TTL_MINUTES = 15;
const MAX_ATTEMPTS = 5;

function hashCode(code: string): string {
  return crypto.createHash('sha256').update(`reset:${code}`).digest('hex');
}

const ARABIC_DIGITS: Record<string, string> = {
  '٠': '0', '١': '1', '٢': '2', '٣': '3', '٤': '4', '٥': '5', '٦': '6', '٧': '7', '٨': '8', '٩': '9',
  '۰': '0', '۱': '1', '۲': '2', '۳': '3', '۴': '4', '۵': '5', '۶': '6', '۷': '7', '۸': '8', '۹': '9',
};

/**
 * A code typed on an Arabic or Persian keyboard arrives as ٠١٢٣٤٥, and a pasted one
 * can carry spaces or an invisible mark. Both must still match the code we stored.
 */
export function normalizeCode(input: string): string {
  return String(input || '')
    .replace(/[٠-٩۰-۹]/g, (char) => ARABIC_DIGITS[char] ?? char)
    .replace(/[\s\u200e\u200f\u00a0-]/g, '');
}

export function newResetCode(): string {
  return String(crypto.randomInt(0, 1000000)).padStart(6, '0');
}

export async function createResetRequest(userId: string, delivered: boolean): Promise<string> {
  const code = newResetCode();
  await q(
    `insert into password_resets (user_id, code_hash, expires_at, delivered)
     values ($1, $2, now() + ($3 || ' minutes')::interval, $4)`,
    [userId, hashCode(code), String(CODE_TTL_MINUTES), delivered]
  );
  return code;
}

export type ResetCheck = { ok: true; id: string } | { ok: false; reason: 'not_found' | 'expired' | 'attempts' | 'mismatch' };

export async function checkResetCode(userId: string, code: string): Promise<ResetCheck> {
  const row = await one<{ id: string; code_hash: string; attempts: number; expired: boolean }>(
    `select id, code_hash, attempts, (expires_at < now()) as expired
       from password_resets
      where user_id = $1 and consumed_at is null
      order by created_at desc limit 1`,
    [userId]
  );
  if (!row) return { ok: false, reason: 'not_found' };
  if (row.expired) return { ok: false, reason: 'expired' };
  if (row.attempts >= MAX_ATTEMPTS) return { ok: false, reason: 'attempts' };

  const matches = crypto.timingSafeEqual(
    Buffer.from(hashCode(code), 'hex'),
    Buffer.from(row.code_hash, 'hex')
  );
  if (!matches) {
    await q('update password_resets set attempts = attempts + 1 where id = $1', [row.id]);
    return { ok: false, reason: 'mismatch' };
  }
  return { ok: true, id: row.id };
}

export async function consumeReset(id: string, newPassword: string, userId: string): Promise<void> {
  await q('update users set password_hash = $1 where id = $2', [hashPassword(newPassword), userId]);
  await q('update password_resets set consumed_at = now() where id = $1', [id]);
  // One place for every code-based change: a new password retires old sessions.
  await bumpSessionVersion(userId);
}

export type PendingReset = {
  id: string;
  user_id: string;
  name: string;
  email: string;
  role: 'admin' | 'partner';
  delivered: boolean;
  created_at: string;
};

export async function pendingResets(): Promise<PendingReset[]> {
  return q<PendingReset>(
    `select pr.id, u.id as user_id, u.name, u.email, u.role, pr.delivered, pr.created_at
       from password_resets pr
       join users u on u.id = pr.user_id
      where pr.consumed_at is null and pr.expires_at > now()
      order by pr.created_at desc
      limit 20`
  );
}

export async function clearResets(userId: string): Promise<void> {
  await q('update password_resets set consumed_at = now() where user_id = $1 and consumed_at is null', [userId]);
}
