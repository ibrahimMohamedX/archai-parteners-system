import { one, q } from './db';
import { DEFAULT_ADMIN_TEMPLATES, DEFAULT_APPROVAL_MESSAGE, DEFAULT_TEMPLATES, DEFAULT_VIP_LABEL, type MessageTemplates } from './whatsapp';
import {
  DEFAULT_PLANS,
  DEFAULT_SETTINGS,
  normalizeSettings,
  type ClosedDeal,
  type CommissionContext,
  type CommissionSettings,
  type Plan,
} from './commission';

export type ProjectStatus = 'open' | 'won' | 'lost';

export type ProjectRow = {
  id: string;
  partner_id: string;
  partner_name: string;
  partner_code: string;
  lead_id: string | null;
  lead_name: string | null;
  lead_phone: string | null;
  title: string;
  value: number | null;
  status: ProjectStatus;
  closed_at: string | null;
  rate_applied: number | null;
  commission_amount: number | null;
  created_at: string;
};

const PROJECT_SELECT = `select pr.id, pr.partner_id, p.name as partner_name, p.code as partner_code,
       pr.lead_id, l.name as lead_name, l.phone as lead_phone,
       pr.title, pr.value::float8 as value, pr.status, pr.closed_at,
       pr.rate_applied::float8 as rate_applied,
       pr.commission_amount::float8 as commission_amount,
       pr.created_at
  from projects pr
  -- A project made from an admin's own lead has no partner; an inner join here hid
  -- it from its own page, from the lead, and from every total.
  left join partners p on p.id = pr.partner_id
  left join leads l on l.id = pr.lead_id`;

export type SettingsRow = CommissionSettings & { updated_at?: string };

type SettingsDbRow = {
  welcome_deals: number | null;
  welcome_rate: number | null;
  base_rate: number | null;
  plans: Plan[] | null;
  currency: string;
  inactivity_months: number | null;
  message_template_ar: string | null;
  message_template_en: string | null;
  admin_message_template_ar: string | null;
  admin_message_template_en: string | null;
  vip_label_ar: string | null;
  approval_message: string | null;
  vip_label_en: string | null;
};

export async function getSettings(): Promise<CommissionSettings> {
  const row = await one<SettingsDbRow>(
    `select welcome_deals, welcome_rate::float8 as welcome_rate, base_rate::float8 as base_rate, plans, currency,
            inactivity_months, message_template_ar, message_template_en, approval_message
       from settings where id = 1`
  );
  if (!row) return normalizeSettings(DEFAULT_SETTINGS);

  return normalizeSettings({
    welcome_deals: Number(row.welcome_deals ?? DEFAULT_SETTINGS.welcome_deals),
    welcome_rate: Number(row.welcome_rate ?? DEFAULT_SETTINGS.welcome_rate),
    base_rate: Number(row.base_rate ?? DEFAULT_SETTINGS.base_rate),
    plans: Array.isArray(row.plans) ? (row.plans as Plan[]) : DEFAULT_PLANS,
    currency: row.currency || 'EGP',
    inactivity_months: Number(row.inactivity_months ?? DEFAULT_SETTINGS.inactivity_months),
    message_templates: {
      ar: row.message_template_ar || DEFAULT_TEMPLATES.ar,
      en: row.message_template_en || DEFAULT_TEMPLATES.en,
    },
    admin_message_templates: {
      ar: row.admin_message_template_ar || DEFAULT_ADMIN_TEMPLATES.ar,
      en: row.admin_message_template_en || DEFAULT_ADMIN_TEMPLATES.en,
    },
    vip_label: {
      ar: row.vip_label_ar || DEFAULT_VIP_LABEL.ar,
      en: row.vip_label_en || DEFAULT_VIP_LABEL.en,
    },
    approval_message: row.approval_message || DEFAULT_APPROVAL_MESSAGE,
  });
}

export async function partnerCommissionContext(
  partnerId: string,
  excludeProjectId?: string | null
): Promise<CommissionContext> {
  const [settings, partner, deals] = await Promise.all([
    getSettings(),
    one<{ rate_override: number | null }>('select rate_override::float8 as rate_override from partners where id = $1', [
      partnerId,
    ]),
    q<ClosedDeal>(
      `select value::float8 as value, coalesce(closed_at, created_at) as closed_at
         from projects
        where partner_id = $1 and status = 'won' and ($2::uuid is null or id <> $2::uuid)
        order by coalesce(closed_at, created_at) asc`,
      [partnerId, excludeProjectId || null]
    ),
  ]);

  return {
    settings,
    override: partner?.rate_override === null || partner?.rate_override === undefined ? null : Number(partner.rate_override),
    closedDeals: deals.map((deal) => ({
      value: deal.value === null ? null : Number(deal.value),
      closed_at: (deal as ClosedDeal).closed_at ?? null,
    })),
  };
}

export async function partnerClosedDeals(partnerId: string): Promise<ClosedDeal[]> {
  const deals = await q<ClosedDeal>(
    `select value::float8 as value, coalesce(closed_at, created_at) as closed_at
       from projects
      where partner_id = $1 and status = 'won'
      order by coalesce(closed_at, created_at) asc`,
    [partnerId]
  );
  return deals.map((deal) => ({
    value: deal.value === null ? null : Number(deal.value),
    closed_at: (deal as ClosedDeal).closed_at ?? null,
  }));
}

export type ProjectFilters = {
  partnerId?: string | null;
  status?: string | null;
  search?: string | null;
  from?: string | null;
  to?: string | null;
};

function projectWhere(filters: ProjectFilters): { clause: string; params: any[] } {
  const where: string[] = [];
  const params: any[] = [];

  if (filters.partnerId) {
    params.push(filters.partnerId);
    where.push(`pr.partner_id = $${params.length}`);
  }
  if (filters.status && filters.status !== 'all') {
    params.push(filters.status);
    where.push(`pr.status = $${params.length}`);
  }
  if (filters.search) {
    params.push(`%${filters.search.trim()}%`);
    const n = params.length;
    where.push(`(pr.title ilike $${n} or coalesce(l.name, '') ilike $${n} or p.name ilike $${n})`);
  }
  if (filters.from) {
    params.push(filters.from);
    where.push(`coalesce(pr.closed_at, pr.created_at) >= $${params.length}`);
  }
  if (filters.to) {
    params.push(filters.to);
    where.push(`coalesce(pr.closed_at, pr.created_at) <= $${params.length}`);
  }

  return { clause: where.length ? `where ${where.join(' and ')}` : '', params };
}

export async function countProjects(filters: ProjectFilters = {}): Promise<number> {
  const { clause, params } = projectWhere(filters);
  const row = await one<{ count: number }>(
    `select count(*)::int as count
       from projects pr
       left join partners p on p.id = pr.partner_id
       left join leads l on l.id = pr.lead_id
       ${clause}`,
    params
  );
  return row?.count ?? 0;
}

export async function listProjects(filters: ProjectFilters & { limit?: number; offset?: number } = {}): Promise<ProjectRow[]> {
  const { clause, params } = projectWhere(filters);
  const limit = Math.min(Math.max(filters.limit ?? 25, 1), 100);
  const offset = Math.max(filters.offset ?? 0, 0);
  return q<ProjectRow>(
    `${PROJECT_SELECT} ${clause} order by coalesce(pr.closed_at, pr.created_at) desc limit ${limit} offset ${offset}`,
    params
  );
}

export async function getProject(id: string): Promise<ProjectRow | null> {
  return one<ProjectRow>(`${PROJECT_SELECT} where pr.id = $1`, [id]);
}

export async function projectsForLead(leadId: string): Promise<ProjectRow[]> {
  return q<ProjectRow>(`${PROJECT_SELECT} where pr.lead_id = $1 order by pr.created_at desc`, [leadId]);
}

export type Metrics = {
  leads: number;
  fresh: number;
  moved: number;
  won: number;
  lost: number;
  projectsWon: number;
  projectsOpen: number;
  value: number;
  commission: number;
  conversion: number;
  workRate: number;
};

function ratio(part: number, total: number): number {
  return total > 0 ? Math.round((part / total) * 100) : 0;
}

export async function partnerMetrics(
  partnerId: string | null,
  from?: string | null,
  to?: string | null
): Promise<Metrics> {
  const leadParams: any[] = [];
  const leadWhere: string[] = [];
  if (partnerId) {
    leadParams.push(partnerId);
    leadWhere.push(`partner_id = $${leadParams.length}`);
  }
  if (from) {
    leadParams.push(from);
    leadWhere.push(`created_at >= $${leadParams.length}`);
  }
  if (to) {
    leadParams.push(to);
    leadWhere.push(`created_at <= $${leadParams.length}`);
  }
  const leadClause = leadWhere.length ? `where ${leadWhere.join(' and ')}` : '';

  const projectParams: any[] = [];
  const projectWhereParts: string[] = [];
  if (partnerId) {
    projectParams.push(partnerId);
    projectWhereParts.push(`partner_id = $${projectParams.length}`);
  }
  const closedParts: string[] = [];
  if (from) {
    projectParams.push(from);
    closedParts.push(`closed_at >= $${projectParams.length}`);
  }
  if (to) {
    projectParams.push(to);
    closedParts.push(`closed_at <= $${projectParams.length}`);
  }
  const closedFilter = closedParts.length ? closedParts.join(' and ') : 'true';
  const projectClause = projectWhereParts.length ? `where ${projectWhereParts.join(' and ')}` : '';

  const [leadStats, projectStats] = await Promise.all([
    one<{ total: number; fresh: number; won: number; lost: number }>(
      `select count(*)::int as total,
              count(*) filter (where status = 'new')::int as fresh,
              count(*) filter (where status = 'won')::int as won,
              count(*) filter (where status = 'lost')::int as lost
         from leads ${leadClause}`,
      leadParams
    ),
    one<{ won: number; open: number; value: number | null; commission: number | null }>(
      `select count(*) filter (where status = 'won' and ${closedFilter})::int as won,
              count(*) filter (where status = 'open')::int as open,
              coalesce(sum(value) filter (where status = 'won' and ${closedFilter}), 0)::float8 as value,
              coalesce(sum(commission_amount) filter (where status = 'won' and ${closedFilter}), 0)::float8 as commission
         from projects ${projectClause}`,
      projectParams
    ),
  ]);

  const leads = leadStats?.total ?? 0;
  // Won means leads that reached اتفقنا; deals are counted separately so the
  // ratio can never pass 100% when one lead carries more than one deal.
  const won = leadStats?.won ?? 0;
  const lost = leadStats?.lost ?? 0;
  const fresh = leadStats?.fresh ?? 0;

  return {
    leads,
    fresh,
    moved: Math.max(0, leads - fresh),
    won,
    lost,
    projectsWon: projectStats?.won ?? 0,
    projectsOpen: projectStats?.open ?? 0,
    value: Number(projectStats?.value ?? 0),
    commission: Number(projectStats?.commission ?? 0),
    conversion: Math.min(100, ratio(won, leads)),
    workRate: ratio(Math.max(0, leads - fresh), leads),
  };
}

export async function partnerCommissionSummary(partnerId: string) {
  return one<{ won: number; value: number; commission: number }>(
    `select count(*) filter (where status = 'won')::int as won,
            coalesce(sum(value) filter (where status = 'won'), 0)::float8 as value,
            coalesce(sum(commission_amount) filter (where status = 'won'), 0)::float8 as commission
       from projects where partner_id = $1`,
    [partnerId]
  );
}

export async function leadById(id: string) {
  return one<{
    id: string;
    partner_id: string | null;
    partner_name: string | null;
    partner_code: string | null;
    admin_id: string | null;
    admin_name: string | null;
    name: string;
    phone: string;
    email: string | null;
    description: string;
    status: string;
    created_at: string;
    track: string | null;
    idea_type: string | null;
    audience: string | null;
    goals: string | null;
    reference_url: string | null;
    shape: string | null;
    budget: string | null;
  }>(
    `select l.id, l.partner_id, p.name as partner_name, p.code as partner_code,
            l.admin_id, a.name as admin_name,
            l.name, l.phone, l.email, l.description, l.status, l.created_at,
            l.track, l.idea_type, l.audience, l.goals, l.reference_url, l.shape, l.budget
       from leads l
       left join partners p on p.id = l.partner_id
       left join users a on a.id = l.admin_id
      where l.id = $1`,
    [id]
  );
}

export async function updateSettings(input: CommissionSettings): Promise<void> {
  const settings = normalizeSettings(input);
  await q(
    `update settings set welcome_deals = $1, welcome_rate = $2, base_rate = $3, plans = $4::jsonb,
            currency = $5, inactivity_months = $6, message_template_ar = $7, message_template_en = $8,
            admin_message_template_ar = $9, admin_message_template_en = $10,
            vip_label_ar = $11, vip_label_en = $12, approval_message = $13,
            updated_at = now()
      where id = 1`,
    [
      settings.welcome_deals,
      settings.welcome_rate,
      settings.base_rate,
      JSON.stringify(settings.plans),
      settings.currency,
      settings.inactivity_months,
      settings.message_templates.ar,
      settings.message_templates.en,
      settings.admin_message_templates.ar,
      settings.admin_message_templates.en,
      settings.vip_label.ar,
      settings.vip_label.en,
      settings.approval_message,
    ]
  );
}
