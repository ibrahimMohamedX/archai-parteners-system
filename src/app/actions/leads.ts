'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { headers } from 'next/headers';
import { one, q } from '@/lib/db';
import { requireAdmin } from '@/lib/auth';
import { getMessages, getLocale } from '@/lib/i18n-server';
import { normalizePhone } from '@/lib/codes';
import { hit } from '@/lib/throttle';
import { buildLeadMessage, whatsappLink } from '@/lib/whatsapp';
import { LEAD_STATUSES, type LeadStatus } from '@/lib/types';
import { commissionAmount, rateForDeal } from '@/lib/commission';
import { getSettings, partnerCommissionContext } from '@/lib/projects';

export type LeadFormState = {
  error?: string;
  ok?: boolean;
  values?: { name?: string; phone?: string; description?: string };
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
  const email = String(formData.get('email') || '').trim().toLowerCase().slice(0, 160);
  const ideaType = String(formData.get('idea_type') || '').trim().slice(0, 80);
  const audience = String(formData.get('audience') || '').trim().slice(0, 80);
  const goals = String(formData.get('goals') || '').trim().slice(0, 400);
  const rawReference = String(formData.get('reference_url') || '').trim().slice(0, 300);
  // Only real web links: a javascript: or data: URL would run in the admin's page.
  const referenceUrl = /^https?:\/\//i.test(rawReference) ? rawReference : '';
  const shape = String(formData.get('shape') || '').trim().slice(0, 80);
  const budget = String(formData.get('budget') || '').trim().slice(0, 80);
  // Whitelisted, not free text: the public form must not be able to write anything else.
  // The type is trusted only when the wizard sent its answers with it; the quick
  // form has no type field, so anything it posts is ignored.
  const fromWizard = !direct && Boolean(String(formData.get('idea_type') || '').trim() || String(formData.get('shape') || '').trim());
  const rawTrack = String(formData.get('track') || '').trim();
  const track = fromWizard && (rawTrack === 'embedded' || rawTrack === 'software') ? rawTrack : '';
  const honeypot = String(formData.get('website') || '').trim();

  const values = { name, phone, description };
  if (name.length < 2) return { error: m.lead.errName, values };
  if (phone.replace(/\D/g, '').length < 8) return { error: m.lead.errPhone, values };
  if (phone.replace(/\D/g, '').length > 15) return { error: m.lead.errPhoneLong, values };

  const headerBag = await headers();
  const ip = (headerBag.get('x-forwarded-for') || '').split(',')[0].trim() || 'local';
  const perIp = await hit(`lead:${ip}`, 8, 3600, 3600);
  const perIpShort = await hit(`lead-min:${ip}`, 3, 60, 0);
  if (!perIp.allowed || !perIpShort.allowed) return { error: m.lead.errThrottle, values };
  // A filled honeypot gets the normal answer and writes nothing.
  if (honeypot) return { ok: true };

  const partner = await one<{ id: string; name: string; phone: string; code: string }>(
    'select id, name, phone, code from partners where lower(code) = lower($1) and active = true',
    [code]
  );
  // An admin code works the same way, and the lead is filed under that admin.
  const admin = partner
    ? null
    : await one<{ id: string; name: string; phone: string | null; code: string }>(
        "select id, name, phone, code from users where lower(code) = lower($1) and role = 'admin' and active = true",
        [code]
      );
  if (!partner && !admin) return { error: m.lead.errPartner };

  // A double click sends the same lead twice: keep the first, answer the second
  // with the same message instead of storing a duplicate.
  const twin = await one<{ id: string }>(
    `select id from leads
      where phone = $1 and name = $2 and created_at > now() - interval '90 seconds'
      order by created_at desc limit 1`,
    [phone, name]
  );

  try {
    if (!twin) await q(
      `insert into leads (partner_id, admin_id, name, phone, description, email, idea_type, audience, goals, reference_url, shape, budget, track)
       values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)`,
      [
        partner ? partner.id : null,
        admin ? admin.id : null,
        name,
        phone,
        description,
        email || null,
        ideaType || null,
        audience || null,
        goals || null,
        referenceUrl || null,
        shape || null,
        budget || null,
        track || null,
      ]
    );
  } catch {
    return { error: m.lead.errGeneric };
  }

  const settings = await getSettings();
  const owner = partner ?? admin!;
  const text = buildLeadMessage({
    locale,
    templates: settings.message_templates,
    admin: Boolean(admin),
    adminTemplates: settings.admin_message_templates,
    adminName: admin ? admin.name : null,
    partnerName: owner.name,
    partnerPhone: owner.phone || '',
    code: owner.code,
    leadName: name,
    phone,
    description,
    direct,
  });

  revalidatePath('/dashboard');
  revalidatePath('/dashboard/leads');

  return { waUrl: whatsappLink(text), partnerName: owner.name, leadName: name };
}

export type LeadStatusResult = { ok: boolean; error?: string } | void;

/** Admin-only. A lead is a record of a client, so deleting one is deliberate. */
export async function deleteLeadAction(formData: FormData): Promise<void> {
  await requireAdmin();
  const id = String(formData.get('id') || '');
  if (!id) return;
  // Projects carry the money history; a lead with a deal is kept, and the admin is
  // told which deal it is instead of watching the button do nothing.
  const deal = await one<{ id: string }>('select id from projects where lead_id = $1 order by created_at asc limit 1', [id]);
  if (deal) {
    redirect(`/dashboard/leads/${id}?blocked=project&project=${deal.id}`);
  }
  await q('delete from leads where id = $1', [id]);
  revalidatePath('/dashboard');
  revalidatePath('/dashboard/leads');
  redirect('/dashboard/leads');
}

export async function updateLeadStatusAction(formData: FormData): Promise<LeadStatusResult> {
  await requireAdmin();
  const { m } = await getMessages();
  const id = String(formData.get('id') || '');
  const status = String(formData.get('status') || '') as LeadStatus;
  const rawValue = String(formData.get('value') || '').trim();
  if (!id || !LEAD_STATUSES.includes(status)) return { ok: false, error: m.common.error };

  const lead = await one<{ id: string; partner_id: string | null; admin_id: string | null; name: string; status: LeadStatus }>(
    'select id, partner_id, admin_id, name, status from leads where id = $1',
    [id]
  );
  if (!lead) return { ok: false, error: m.common.error };

  // Someone else changed this lead while the page was open: say so, do not overwrite.
  const seen = String(formData.get('current') || '');
  if (seen && seen !== lead.status) return { ok: false, error: m.lead.changedElsewhere };

  // One way only: a won deal may fall to lost, never back to an earlier stage.
  if (lead.status === 'won' && status !== 'won' && status !== 'lost') {
    return { ok: false, error: m.lead.wonLocked };
  }

  const wasWon = lead.status === 'won';

  // A deal that fell through after being won: the project stops counting as won,
  // so the totals, the partner's commission and the counters follow it down.
  if (wasWon && status !== 'won') {
    await q(
      `update projects
          set status = 'lost', closed_at = null, rate_applied = null, commission_amount = null
        where lead_id = $1 and status = 'won'`,
      [id]
    );
  }

  if (status === 'won') {
    const parsed = rawValue ? Number(rawValue.replace(/,/g, '')) : null;
    const value = parsed !== null && Number.isFinite(parsed) && parsed >= 0 ? Math.round(parsed * 100) / 100 : null;
    const existing = await one<{ id: string; rate_applied: number | null }>(
      'select id, rate_applied::float8 as rate_applied from projects where lead_id = $1 order by created_at asc limit 1',
      [lead.id]
    );

    if (!existing) {
      // No ON CONFLICT here: it depends on a partial index that a database created
      // before this migration may not have, and when it fails the lead has already
      // moved. Insert, then confirm the row really exists.
      let created: { id: string } | null = null;
      try {
        created = await one<{ id: string }>(
          `insert into projects (partner_id, admin_id, lead_id, title, value, status, closed_at)
           values ($1, $2, $3, $4, $5, 'won', now())
           returning id`,
          [lead.partner_id, lead.admin_id, lead.id, lead.name, value]
        );
      } catch (error) {
        console.error('[leads] project insert failed', error);
        return { ok: false, error: m.lead.projectFailed };
      }
      if (!created) return { ok: false, error: m.lead.projectFailed };
      if (created && lead.partner_id) {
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

    if (existing) {
      const project = await one<{ status: string; value: number | null }>(
        'select status, value::float8 as value from projects where id = $1',
        [existing.id]
      );
      if (project && project.status !== 'won' && lead.partner_id) {
        const context = await partnerCommissionContext(lead.partner_id, existing.id);
        const { rate } = rateForDeal(context);
        const projectValue = rawValue ? value : project.value;
        await q(
          "update projects set status = 'won', closed_at = now(), rate_applied = $1, commission_amount = $2 where id = $3",
          [rate, commissionAmount(projectValue, rate), existing.id]
        );
      }
    }
  }

  await q('update leads set status = $1 where id = $2', [status, id]);

  revalidatePath('/dashboard');
  revalidatePath('/dashboard/leads');
  revalidatePath('/dashboard/projects');
  if (id) revalidatePath(`/dashboard/leads/${id}`);
  return { ok: true };
}

export type ManualLeadState = { ok?: boolean; error?: string } | null;

export async function createManualLeadAction(_prev: ManualLeadState, formData: FormData): Promise<ManualLeadState> {
  const me = await requireAdmin();
  const { m } = await getMessages();

  const chosen = String(formData.get('partner_id') || '');
  // "admin" means the lead belongs to the admin who added it, not to a partner.
  const partnerId = chosen === 'admin' ? null : chosen;
  const name = String(formData.get('name') || '').trim().slice(0, 80);
  const phone = normalizePhone(String(formData.get('phone') || ''));
  const description = String(formData.get('description') || '').trim().slice(0, 600);
  const track = String(formData.get('track') || '').trim();

  if (name.length < 2) return { error: m.lead.errName };
  if (phone.replace(/\D/g, '').length < 8) return { error: m.lead.errPhone };
  if (phone.replace(/\D/g, '').length > 15) return { error: m.lead.errPhoneLong };
  if (!chosen) return { error: m.dash.addLeadPickPartnerError };

  // Two quick clicks on the save button must not make two leads.
  const twin = await one<{ id: string }>(
    `select id from leads
      where phone = $1 and name = $2 and created_at > now() - interval '90 seconds'
      order by created_at desc limit 1`,
    [phone, name]
  );
  if (twin) return { error: m.dash.addLeadDuplicate };

  try {
    await q('insert into leads (partner_id, admin_id, name, phone, description, track) values ($1, $2, $3, $4, $5, $6)', [
      partnerId,
      partnerId ? null : me.id,
      name,
      phone,
      description,
      track === 'embedded' || track === 'software' ? track : null,
    ]);
  } catch {
    return { error: m.lead.errGeneric };
  }

  revalidatePath('/dashboard/leads');
  revalidatePath('/dashboard');
  return { ok: true };
}
