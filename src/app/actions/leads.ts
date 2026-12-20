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
import { commissionAmount, rateForDeal } from '@/lib/commission';
import { getSettings, partnerCommissionContext } from '@/lib/projects';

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

  const settings = await getSettings();
  const text = buildLeadMessage({
    locale,
    templates: settings.message_templates,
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
  const rawValue = String(formData.get('value') || '').trim();
  if (!id || !LEAD_STATUSES.includes(status)) return;

  const lead = await one<{ id: string; partner_id: string; name: string; status: LeadStatus }>(
    'select id, partner_id, name, status from leads where id = $1',
    [id]
  );
  if (!lead) return;

  // A lead that reached "اتفقنا" is a closed deal: it never goes back.
  if (lead.status === 'won' && status !== 'won') return;

  await q('update leads set status = $1 where id = $2', [status, id]);

  if (status === 'won') {
    const parsed = rawValue ? Number(rawValue.replace(/,/g, '')) : null;
    const value = parsed !== null && Number.isFinite(parsed) && parsed >= 0 ? Math.round(parsed * 100) / 100 : null;
    const existing = await one<{ id: string; rate_applied: number | null }>(
      'select id, rate_applied::float8 as rate_applied from projects where lead_id = $1 order by created_at asc limit 1',
      [lead.id]
    );

    if (!existing) {
      const created = await one<{ id: string }>(
        `insert into projects (partner_id, lead_id, title, value, status, closed_at)
         values ($1, $2, $3, $4, 'won', now()) returning id`,
        [lead.partner_id, lead.id, lead.name, value]
      );
      if (created) {
        const context = await partnerCommissionContext(lead.partner_id, created.id);
        const { rate } = rateForDeal(context);
        await q('update projects set rate_applied = $1, commission_amount = $2 where id = $3', [
          rate,
          commissionAmount(value, rate),
          created.id,
        ]);
      }
    } else if (rawValue) {
      await q('update projects set value = $1, commission_amount = round($1 * coalesce(rate_applied, 0)) / 100 where id = $2', [
        value,
        existing.id,
      ]);
    }
  }

  revalidatePath('/dashboard');
  revalidatePath('/dashboard/leads');
  revalidatePath('/dashboard/projects');
  if (id) revalidatePath(`/dashboard/leads/${id}`);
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
