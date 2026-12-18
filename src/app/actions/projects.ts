'use server';

import { revalidatePath } from 'next/cache';
import { one, q } from '@/lib/db';
import { requireAdmin } from '@/lib/auth';
import { getMessages } from '@/lib/i18n-server';
import { commissionAmount, rateForDeal, type TargetType } from '@/lib/commission';
import { getProject, partnerCommissionContext, updateSettings } from '@/lib/projects';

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
    const { rate } = rateForDeal(context, value);
    await q('update projects set rate_applied = $1, commission_amount = $2 where id = $3', [
      rate,
      commissionAmount(value, rate),
      created.id,
    ]);
  }

  await refresh(created.id);
  return { ok: true, id: created.id };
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
    const { rate } = rateForDeal(context, value);
    await q(
      'update projects set title = $1, value = $2, status = $3, closed_at = $4, rate_applied = $5, commission_amount = $6 where id = $7',
      [title || m.projects.untitled, value, status, closedAt, rate, commissionAmount(value, rate), id]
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

  const firstDeals = Number(String(formData.get('first_deals') || '3'));
  const firstRate = Number(String(formData.get('first_rate') || '10'));
  const baseRate = Number(String(formData.get('base_rate') || '5'));
  const targetType = String(formData.get('target_type') || 'amount') as TargetType;
  const targetAmountRaw = String(formData.get('target_amount') || '').trim();
  const targetDealsRaw = String(formData.get('target_deals') || '').trim();
  const afterRaw = String(formData.get('rate_after_target') || '').trim();
  const currency = String(formData.get('currency') || 'EGP').trim().toUpperCase().slice(0, 6) || 'EGP';

  if (!Number.isFinite(firstDeals) || firstDeals < 0 || firstDeals > 1000) return { error: m.projects.errSettings };
  if (!Number.isFinite(firstRate) || firstRate < 0 || firstRate > 100) return { error: m.projects.errSettings };
  if (!Number.isFinite(baseRate) || baseRate < 0 || baseRate > 100) return { error: m.projects.errSettings };
  if (targetType !== 'amount' && targetType !== 'deals') return { error: m.projects.errSettings };

  const targetAmount = targetAmountRaw ? Number(targetAmountRaw.replace(/,/g, '')) : null;
  const targetDeals = targetDealsRaw ? Number(targetDealsRaw) : null;
  const afterTarget = afterRaw ? Number(afterRaw.replace(/%/g, '')) : null;

  if (targetAmount !== null && (!Number.isFinite(targetAmount) || targetAmount < 0)) return { error: m.projects.errSettings };
  if (targetDeals !== null && (!Number.isFinite(targetDeals) || targetDeals < 0)) return { error: m.projects.errSettings };
  if (afterTarget !== null && (!Number.isFinite(afterTarget) || afterTarget < 0 || afterTarget > 100)) {
    return { error: m.projects.errSettings };
  }

  await updateSettings({
    first_deals: Math.trunc(firstDeals),
    first_rate: firstRate,
    base_rate: baseRate,
    target_type: targetType,
    target_amount: targetAmount,
    target_deals: targetDeals === null ? null : Math.trunc(targetDeals),
    rate_after_target: afterTarget,
    currency,
  });

  revalidatePath('/dashboard/settings');
  revalidatePath('/dashboard/partners');
  revalidatePath('/dashboard/projects');
  revalidatePath('/dashboard');
  return { ok: true };
}
