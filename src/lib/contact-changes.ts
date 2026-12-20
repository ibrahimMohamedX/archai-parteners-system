import crypto from 'node:crypto';
import { one, q } from './db';

const CODE_TTL_MINUTES = 15;
const MAX_ATTEMPTS = 5;

function hashCode(code: string): string {
  return crypto.createHash('sha256').update(`contact:${code}`).digest('hex');
}

export function newContactCode(): string {
  return String(crypto.randomInt(0, 1000000)).padStart(6, '0');
}

/** Opens a pending email change and returns the code that must be typed back. */
export async function createEmailChange(partnerId: string, newEmail: string): Promise<string> {
  await q('update partner_contact_changes set consumed_at = now() where partner_id = $1 and consumed_at is null', [
    partnerId,
  ]);
  const code = newContactCode();
  await q(
    `insert into partner_contact_changes (partner_id, new_email, code_hash, expires_at)
     values ($1, $2, $3, now() + ($4 || ' minutes')::interval)`,
    [partnerId, newEmail, hashCode(code), String(CODE_TTL_MINUTES)]
  );
  return code;
}

export type ChangeCheck =
  | { ok: true; id: string; newEmail: string }
  | { ok: false; reason: 'not_found' | 'expired' | 'attempts' | 'mismatch' };

export async function checkEmailChangeCode(partnerId: string, code: string): Promise<ChangeCheck> {
  const row = await one<{ id: string; new_email: string; code_hash: string; attempts: number; expired: boolean }>(
    `select id, new_email, code_hash, attempts, (expires_at < now()) as expired
       from partner_contact_changes
      where partner_id = $1 and consumed_at is null
      order by created_at desc limit 1`,
    [partnerId]
  );
  if (!row) return { ok: false, reason: 'not_found' };
  if (row.expired) return { ok: false, reason: 'expired' };
  if (row.attempts >= MAX_ATTEMPTS) return { ok: false, reason: 'attempts' };

  const matches = crypto.timingSafeEqual(Buffer.from(hashCode(code), 'hex'), Buffer.from(row.code_hash, 'hex'));
  if (!matches) {
    await q('update partner_contact_changes set attempts = attempts + 1 where id = $1', [row.id]);
    return { ok: false, reason: 'mismatch' };
  }
  return { ok: true, id: row.id, newEmail: row.new_email };
}

export async function consumeEmailChange(id: string): Promise<void> {
  await q('update partner_contact_changes set consumed_at = now() where id = $1', [id]);
}

export async function pendingEmailChange(partnerId: string) {
  return one<{ id: string; new_email: string; created_at: string; expires_at: string }>(
    `select id, new_email, created_at, expires_at
       from partner_contact_changes
      where partner_id = $1 and consumed_at is null and expires_at > now()
      order by created_at desc limit 1`,
    [partnerId]
  );
}

export async function cancelEmailChange(partnerId: string): Promise<void> {
  await q('update partner_contact_changes set consumed_at = now() where partner_id = $1 and consumed_at is null', [
    partnerId,
  ]);
}
