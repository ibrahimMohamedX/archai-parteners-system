'use server';

import { revalidatePath } from 'next/cache';
import { headers } from 'next/headers';
import { one, q } from '@/lib/db';
import { requireAdmin } from '@/lib/auth';
import { getMessages, getLocale } from '@/lib/i18n-server';
import { normalizePhone } from '@/lib/codes';
import { rateLimit } from '@/lib/rate-limit';
import { buildLeadMessage, whatsappLink } from '@/lib/whatsapp';
import { LEAD_STATUSES, type LeadStatus } from '@/lib/types';

export type LeadFormState = {
  error?: string;
  waUrl?: string;
  partnerName?: string;
  leadName?: string;
} | null;

export async function createLeadAction(_prev: LeadFormState, formData: FormData): Promise<LeadFormState> {
  const { m } = await getMessages();
  const locale = await getLocale();

  const code = String(formData.get('code') || '').trim();
  const direct = String(formData.get('mode') || '') === 'direct';
  const name = String(formData.get('name') || '').trim().slice(0, 80);
  const phone = normalizePhone(String(formData.get('phone') || ''));
  const description = direct ? '' : String(formData.get('description') || '').trim().slice(0, 600);

  if (name.length < 2) return { error: m.lead.errName };
  if (phone.replace(/\D/g, '').length < 8) return { error: m.lead.errPhone };

  const headerBag = await headers();
  const ip = (headerBag.get('x-forwarded-for') || '').split(',')[0].trim() || 'local';
  if (!rateLimit(`lead:${ip}`, 8)) return { error: m.lead.errGeneric };

  const partner = await one<{ id: string; name: string; phone: string; code: string }>(
    'select id, name, phone, code from partners where lower(code) = lower($1) and active = true',
    [code]
  );
  if (!partner) return { error: m.lead.errPartner };

  try {
    await q('insert into leads (partner_id, name, phone, description) values ($1, $2, $3, $4)', [
      partner.id,
      name,
      phone,
      description,
    ]);
  } catch {
    return { error: m.lead.errGeneric };
  }

  const text = buildLeadMessage({
    locale,
    partnerName: partner.name,
    partnerPhone: partner.phone,
    code: partner.code,
    leadName: name,
    phone,
    description,
    direct,
  });

  revalidatePath('/dashboard');
  revalidatePath('/dashboard/leads');

  return { waUrl: whatsappLink(text), partnerName: partner.name, leadName: name };
}

export async function updateLeadStatusAction(formData: FormData): Promise<void> {
  await requireAdmin();
  const id = String(formData.get('id') || '');
  const status = String(formData.get('status') || '') as LeadStatus;
  if (!id || !LEAD_STATUSES.includes(status)) return;
  await q('update leads set status = $1 where id = $2', [status, id]);
  revalidatePath('/dashboard');
  revalidatePath('/dashboard/leads');
}

export type ManualLeadState = { ok?: boolean; error?: string } | null;

export async function createManualLeadAction(_prev: ManualLeadState, formData: FormData): Promise<ManualLeadState> {
  await requireAdmin();
  const { m } = await getMessages();

  const partnerId = String(formData.get('partner_id') || '');
  const name = String(formData.get('name') || '').trim().slice(0, 80);
  const phone = normalizePhone(String(formData.get('phone') || ''));
  const description = String(formData.get('description') || '').trim().slice(0, 600);

  if (name.length < 2) return { error: m.lead.errName };
  if (phone.replace(/\D/g, '').length < 8) return { error: m.lead.errPhone };
  if (!partnerId) return { error: m.lead.errPartner };

  try {
    await q('insert into leads (partner_id, name, phone, description) values ($1, $2, $3, $4)', [
      partnerId,
      name,
      phone,
      description,
    ]);
  } catch {
    return { error: m.lead.errGeneric };
  }

  revalidatePath('/dashboard/leads');
  revalidatePath('/dashboard');
  return { ok: true };
}
