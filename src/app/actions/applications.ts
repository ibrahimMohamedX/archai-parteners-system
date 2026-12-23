'use server';

import { revalidatePath } from 'next/cache';
import { headers } from 'next/headers';
import { one, q } from '@/lib/db';
import { requireAdmin } from '@/lib/auth';
import { getMessages } from '@/lib/i18n-server';
import { hashPassword } from '@/lib/auth';
import { normalizePhone, tempPassword, uniqueCode } from '@/lib/codes';
import { hit } from '@/lib/throttle';
import { findDuplicate } from '@/lib/dedupe';
import { partnerWelcomeMessage } from '@/lib/whatsapp';
import { getSettings } from '@/lib/projects';

export type ApplyState = { ok?: boolean; error?: string } | null;
export type DecideState = {
  ok?: boolean;
  error?: string;
  password?: string;
  loginEmail?: string;
  code?: string;
  /** The WhatsApp message, built from the template saved in settings. */
  welcome?: string;
} | null;

const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

export async function applyAsPartnerAction(_prev: ApplyState, formData: FormData): Promise<ApplyState> {
  const { m } = await getMessages();

  const name = String(formData.get('name') || '').trim().slice(0, 80);
  const phone = normalizePhone(String(formData.get('phone') || ''));
  const email = String(formData.get('email') || '').trim().toLowerCase();
  const facebook = String(formData.get('facebook') || '').trim().slice(0, 200);
  const faculty = String(formData.get('faculty') || '').trim().slice(0, 120);
  const university = String(formData.get('university') || '').trim().slice(0, 120);
  const note = String(formData.get('note') || '').trim().slice(0, 500);

  if (name.length < 2) return { error: m.lead.errName };
  if (faculty.length < 2) return { error: m.apply.errFaculty };
  if (university.length < 2) return { error: m.apply.errUniversity };
  const digits = phone.replace(/\D/g, '');
  if (digits.length < 8) return { error: m.lead.errPhone };
  if (digits.length > 15) return { error: m.lead.errPhoneLong };
  if (email && !EMAIL_RE.test(email)) return { error: m.common.errEmail };
  if (facebook && !/^https?:\/\//i.test(facebook)) return { error: m.apply.errFacebook };

  const bag = await headers();
  const ip = (bag.get('x-forwarded-for') || '').split(',')[0].trim() || 'local';
  const perIp = await hit(`apply:${ip}`, 5, 3600, 3600);
  if (!perIp.allowed) return { error: m.lead.errThrottle };
  if (String(formData.get('website') || '').trim()) return { ok: true };

  const duplicate = await findDuplicate({ email, phone, facebook });
  if (duplicate === 'email') return { error: m.common.errEmailDup };
  if (duplicate === 'phone') return { error: m.common.errPhoneDup };
  if (duplicate === 'facebook') return { error: m.common.errFacebookDup };

  await q(
    'insert into partner_applications (name, phone, email, facebook, faculty, university, note) values ($1, $2, $3, $4, $5, $6, $7)',
    [name, phone, email || null, facebook || null, faculty || null, university || null, note || null]
  );

  // No revalidate: the admin page is dynamic, and revalidating here would remount
  // the public form and wipe the confirmation it just received.
  return { ok: true };
}

export async function approveApplicationAction(_prev: DecideState, formData: FormData): Promise<DecideState> {
  await requireAdmin();
  const { m } = await getMessages();
  const id = String(formData.get('id') || '');
  if (!id) return { error: m.common.error };

  const application = await one<{
    id: string;
    name: string;
    phone: string;
    email: string | null;
    faculty: string | null;
    university: string | null;
    status: string;
  }>(
    'select id, name, phone, email, faculty, university, status from partner_applications where id = $1',
    [id]
  );
  if (!application || application.status !== 'pending') return { error: m.common.error };

  const code = await uniqueCode(application.name);
  const password = tempPassword();
  const loginEmail = application.email || `${code}@archai.partners`;

  // What the applicant wrote at application time comes with them, so the admin does not lose it.
  const partner = await one<{ id: string }>(
    'insert into partners (name, phone, email, faculty, university, code) values ($1, $2, $3, $4, $5, $6) returning id',
    [application.name, application.phone, application.email || null, application.faculty, application.university, code]
  );
  if (!partner) return { error: m.common.error };

  await q('insert into users (email, password_hash, name, role, partner_id) values ($1, $2, $3, $4, $5)', [
    loginEmail,
    hashPassword(password),
    application.name,
    'partner',
    partner.id,
  ]);

  await q(
    "update partner_applications set status = 'approved', decided_at = now(), partner_id = $2 where id = $1",
    [id, partner.id]
  );

  // The message comes from settings, so the admin's saved wording is what the button sends.
  const settings = await getSettings();
  const welcome = partnerWelcomeMessage({
    template: settings.approval_message,
    name: application.name,
    email: loginEmail,
    password,
  });

  // No revalidate here either: it would remount the row and hide the password we just minted.
  return { ok: true, password, loginEmail, code, welcome };
}

/**
 * Remove a decided application from the record. Pending rows are never deleted:
 * that is a real person's request waiting for an answer.
 */
export async function deleteApplicationAction(formData: FormData): Promise<void> {
  await requireAdmin();
  const id = String(formData.get('id') || '');
  if (!id) return;
  await q("delete from partner_applications where id = $1 and status <> 'pending'", [id]);
  revalidatePath('/dashboard/applications');
}

export async function rejectApplicationAction(formData: FormData): Promise<void> {
  await requireAdmin();
  const id = String(formData.get('id') || '');
  if (!id) return;
  await q("update partner_applications set status = 'rejected', decided_at = now() where id = $1 and status = 'pending'", [id]);
  revalidatePath('/dashboard/applications');
}
