'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { one, q } from '@/lib/db';
import { requireAdmin } from '@/lib/auth';
import { getMessages } from '@/lib/i18n-server';
import { commissionAmount, rateForDeal, type Plan } from '@/lib/commission';
import { getProject, partnerCommissionContext, updateSettings } from '@/lib/projects';
import { DEFAULT_ADMIN_TEMPLATES, DEFAULT_TEMPLATES, DEFAULT_VIP_LABEL } from '@/lib/whatsapp';

export type ProjectState = { ok?: boolean; error?: string; id?: string } | null;

function parseValue(raw: FormDataEntryValue | null): number | null {
  const text = String(raw ?? '').trim();
  if (!text) return null;
  const value = Number(text.replace(/,/g, ''));
  if (!Number.isFinite(value) || value < 0) return null;
  return Math.round(value * 100) / 100;
}

async function refresh(id?: string | null) {
  revalidatePath('/dashboard');
  revalidatePath('/dashboard/projects');
  revalidatePath('/dashboard/leads');
  revalidatePath('/dashboard/partners');
  if (id) revalidatePath(`/dashboard/projects/${id}`);
}

export async function createProjectAction(_prev: ProjectState, formData: FormData): Promise<ProjectState> {
  await requireAdmin();
  const { m } = await getMessages();

  const partnerId = String(formData.get('partner_id') || '');
  const leadId = String(formData.get('lead_id') || '') || null;
  const title = String(formData.get('title') || '').trim().slice(0, 120);
  const value = parseValue(formData.get('value'));
  const status = String(formData.get('status') || 'open');
  const allowed = ['open', 'won', 'lost'];

  if (!partnerId) return { error: m.projects.errPartner };
  if (!allowed.includes(status)) return { error: m.common.error };
  if (formData.get('value') && String(formData.get('value')).trim() && value === null) return { error: m.projects.errValue };

  const created = await one<{ id: string }>(
    `insert into projects (partner_id, lead_id, title, value, status, closed_at)
     values ($1, $2, $3, $4, $5, $6) returning id`,
    [partnerId, leadId, title || m.projects.untitled, value, status, status === 'won' ? new Date().toISOString() : null]
  );
  if (!created) return { error: m.common.error };

  if (status === 'won') {
    const context = await partnerCommissionContext(partnerId, created.id);
    const { rate } = rateForDeal(context);
    await q('update projects set rate_applied = $1, commission_amount = $2 where id = $3', [
      rate,
      commissionAmount(value, rate),
      created.id,
    ]);
  }

  await refresh(created.id);
  return { ok: true, id: created.id };
}

/** Turns a lead into a project, so the deal carries the lead that produced it. */
export async function createProjectFromLeadAction(formData: FormData): Promise<void> {
  await requireAdmin();
  const leadId = String(formData.get('lead_id') || '');
  if (!leadId) return;

  const lead = await one<{ id: string; name: string; partner_id: string | null; admin_id: string | null }>(
    'select id, name, partner_id, admin_id from leads where id = $1',
    [leadId]
  );
  if (!lead) return;

  // One project per lead: an existing one is opened rather than duplicated.
  const existing = await one<{ id: string }>('select id from projects where lead_id = $1 order by created_at asc limit 1', [leadId]);
  if (existing) redirect(`/dashboard/projects/${existing.id}`);

  const status = ['open', 'won', 'lost'].includes(String(formData.get('status'))) ? String(formData.get('status')) : 'open';
  const value = parseValue(formData.get('value'));
  const created = await one<{ id: string }>(
    `insert into projects (partner_id, admin_id, lead_id, title, value, status, closed_at)
     values ($1, $2, $3, $4, $5, $6, $7) returning id`,
    [lead.partner_id, lead.admin_id, lead.id, lead.name, value, status, status === 'won' ? new Date().toISOString() : null]
  );
  if (!created) return;

  if (status === 'won' && lead.partner_id) {
    const context = await partnerCommissionContext(lead.partner_id, created.id);
    const { rate } = rateForDeal(context);
    await q('update projects set rate_applied = $1, commission_amount = $2 where id = $3', [
      rate,
      commissionAmount(value, rate),
      created.id,
    ]);
  }

  await refresh(created.id);
  redirect(`/dashboard/projects/${created.id}`);
}

export async function updateProjectAction(_prev: ProjectState, formData: FormData): Promise<ProjectState> {
  await requireAdmin();
  const { m } = await getMessages();

  const id = String(formData.get('id') || '');
  if (!id) return { error: m.common.error };

  const existing = await getProject(id);
  if (!existing) return { error: m.common.error };

  const title = String(formData.get('title') || '').trim().slice(0, 120);
  const value = parseValue(formData.get('value'));
  const status = String(formData.get('status') || existing.status);
  // The lead can be attached (or cleared) later, when the admin knows which one it was.
  const leadRaw = formData.get('lead_id');
  const leadId = leadRaw === null ? undefined : String(leadRaw).trim() || null;
  if (leadId) {
    const taken = await one<{ id: string }>('select id from projects where lead_id = $1 and id <> $2 limit 1', [leadId, id]);
    if (taken) return { error: m.projects.leadTaken };
  }
  const closedRaw = String(formData.get('closed_at') || '').trim();
  const allowed = ['open', 'won', 'lost'];

  if (!allowed.includes(status)) return { error: m.common.error };
  if (formData.get('value') && String(formData.get('value')).trim() && value === null) return { error: m.projects.errValue };

  let closedAt: string | null = null;
  if (status === 'won') {
    if (closedRaw) {
      const parsed = new Date(closedRaw);
      closedAt = Number.isNaN(parsed.getTime()) ? new Date().toISOString() : parsed.toISOString();
    } else {
      closedAt = existing.closed_at || new Date().toISOString();
    }
  }

  if (status === 'won') {
    const context = await partnerCommissionContext(existing.partner_id, id);
    const { rate } = rateForDeal(context);
    await q(
      `update projects
          set title = $1, value = $2, status = $3, closed_at = $4, rate_applied = $5, commission_amount = $6,
              lead_id = coalesce($8, lead_id)
        where id = $7`,
      [title || m.projects.untitled, value, status, closedAt, rate, commissionAmount(value, rate), id, leadId ?? null]
    );
  } else {
    await q(
      'update projects set title = $1, value = $2, status = $3, closed_at = null, rate_applied = null, commission_amount = null where id = $4',
      [title || m.projects.untitled, value, status, id]
    );
  }

  await refresh(id);
  return { ok: true, id };
}

export async function deleteProjectAction(formData: FormData): Promise<void> {
  await requireAdmin();
  const id = String(formData.get('id') || '');
  if (!id) return;
  await q('delete from projects where id = $1', [id]);
  await refresh();
}

export async function setPartnerOverrideAction(_prev: ProjectState, formData: FormData): Promise<ProjectState> {
  await requireAdmin();
  const { m } = await getMessages();

  const partnerId = String(formData.get('partner_id') || '');
  if (!partnerId) return { error: m.common.error };

  const raw = String(formData.get('rate_override') || '').trim();
  let override: number | null = null;
  if (raw) {
    const parsed = Number(raw.replace(/%/g, ''));
    if (!Number.isFinite(parsed) || parsed < 0 || parsed > 100) return { error: m.projects.errRate };
    override = Math.round(parsed * 100) / 100;
  }

  await q('update partners set rate_override = $1 where id = $2', [override, partnerId]);
  revalidatePath('/dashboard/partners');
  revalidatePath(`/dashboard/partners/${partnerId}`);
  revalidatePath('/dashboard');
  return { ok: true };
}

export type SettingsState = { ok?: boolean; error?: string } | null;

export async function saveSettingsAction(_prev: SettingsState, formData: FormData): Promise<SettingsState> {
  await requireAdmin();
  const { m } = await getMessages();

  const currency = String(formData.get('currency') || 'EGP').trim().toUpperCase().slice(0, 6) || 'EGP';

  const plansRaw = String(formData.get('plans') || '').trim();
  let parsedPlans: Plan[] = [];
  try {
    const parsed = plansRaw ? JSON.parse(plansRaw) : [];
    parsedPlans = Array.isArray(parsed)
      ? parsed.map((row: any) => ({ target: Number(row?.target), rate: Number(row?.rate) }))
      : [];
  } catch {
    return { error: m.projects.errPlans };
  }
  if (!parsedPlans.length) return { error: m.projects.errPlans };
  if (parsedPlans.some((plan) => !Number.isFinite(plan.target) || plan.target < 1)) return { error: m.projects.errPlans };
  if (parsedPlans.some((plan) => !Number.isFinite(plan.rate) || plan.rate < 0 || plan.rate > 100)) {
    return { error: m.projects.errPlans };
  }

  const welcomeDeals = Number(String(formData.get('welcome_deals') || '3').trim() || '3');
  const welcomeRate = Number(String(formData.get('welcome_rate') || '10').trim() || '10');
  const baseRate = Number(String(formData.get('base_rate') || '5').trim() || '5');
  if (!Number.isFinite(welcomeDeals) || welcomeDeals < 0 || welcomeDeals > 1000) return { error: m.projects.errSettings };
  if (!Number.isFinite(welcomeRate) || welcomeRate < 0 || welcomeRate > 100) return { error: m.projects.errSettings };
  if (!Number.isFinite(baseRate) || baseRate < 0 || baseRate > 100) return { error: m.projects.errSettings };

  const inactivityMonths = Number(String(formData.get('inactivity_months') || '2').trim() || '2');
  if (!Number.isFinite(inactivityMonths) || inactivityMonths < 0 || inactivityMonths > 24) {
    return { error: m.projects.errSettings };
  }

  const templateAr = String(formData.get('message_template_ar') || '').trim();
  const templateEn = String(formData.get('message_template_en') || '').trim();
  if (templateAr.length > 1200 || templateEn.length > 1200) return { error: m.projects.errSettings };

  const adminTemplateAr = String(formData.get('admin_message_template_ar') || '').trim();
  const adminTemplateEn = String(formData.get('admin_message_template_en') || '').trim();
  if (adminTemplateAr.length > 1200 || adminTemplateEn.length > 1200) return { error: m.projects.errSettings };

  const approvalMessage = String(formData.get('approval_message') || '').slice(0, 4000);
  const vipAr = String(formData.get('vip_label_ar') || '').trim().slice(0, 24);
  const vipEn = String(formData.get('vip_label_en') || '').trim().slice(0, 24);

  await updateSettings({
    welcome_deals: Math.trunc(welcomeDeals),
    welcome_rate: welcomeRate,
    base_rate: baseRate,
    plans: parsedPlans,
    currency,
    inactivity_months: Math.trunc(inactivityMonths),
    message_templates: {
      ar: templateAr || DEFAULT_TEMPLATES.ar,
      en: templateEn || DEFAULT_TEMPLATES.en,
    },
    admin_message_templates: {
      ar: adminTemplateAr || DEFAULT_ADMIN_TEMPLATES.ar,
      en: adminTemplateEn || DEFAULT_ADMIN_TEMPLATES.en,
    },
    approval_message: approvalMessage,
    vip_label: {
      ar: vipAr || DEFAULT_VIP_LABEL.ar,
      en: vipEn || DEFAULT_VIP_LABEL.en,
    },
  });

  revalidatePath('/dashboard/settings');
  revalidatePath('/dashboard/partners');
  revalidatePath('/dashboard/projects');
  revalidatePath('/dashboard');
  return { ok: true };
}
