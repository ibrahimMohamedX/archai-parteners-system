import { DEFAULT_APPROVAL_MESSAGE } from './whatsapp';

export type Plan = { target: number; rate: number };

export type CommissionSettings = {
  welcome_deals: number;
  welcome_rate: number;
  base_rate: number;
  plans: Plan[];
  currency: string;
  inactivity_months: number;
  message_templates: { ar: string; en: string };
  admin_message_templates: { ar: string; en: string };
  vip_label: { ar: string; en: string };
  /** The WhatsApp message sent to a partner the moment the application is approved. */
  approval_message: string;
};

export const DEFAULT_PLANS: Plan[] = [
  { target: 5, rate: 8 },
  { target: 8, rate: 9 },
  { target: 10, rate: 10 },
];

export const DEFAULT_SETTINGS: CommissionSettings = {
  welcome_deals: 3,
  welcome_rate: 10,
  base_rate: 5,
  plans: DEFAULT_PLANS,
  currency: 'EGP',
  inactivity_months: 2,
  message_templates: { ar: '', en: '' },
  admin_message_templates: { ar: '', en: '' },
  vip_label: { ar: '', en: '' },
  approval_message: '',
};

export type ClosedDeal = { value: number | null; closed_at?: string | null };

export type CommissionContext = {
  settings: CommissionSettings;
  override: number | null;
  closedDeals: ClosedDeal[];
  now?: Date;
};

export type RateKind = 'override' | 'welcome' | 'plan' | 'base' | 'inactive';

export type RateResult = {
  rate: number;
  kind: RateKind;
  /** The plan the partner is on this month (null means the base rate). */
  plan: Plan | null;
  /** The plan above the current one, when there is one. */
  nextPlan: Plan | null;
  /** Deals closed this month. */
  monthDeals: number;
  /** The target the partner is working toward this month. */
  monthTarget: number | null;
  /** Deals closed this month as a percentage of that target. */
  monthPercent: number | null;
  /** Deals still on the welcome rate. */
  welcomeLeft: number;
  /** Deals closed last month, which set this month's plan. */
  lastMonthDeals: number;
  /** True when the partner closed nothing for the whole inactivity window. */
  inactive: boolean;
};

export const BUSINESS_TIMEZONE = 'Africa/Cairo';

export function num(value: unknown): number | null {
  if (value === null || value === undefined || value === '') return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

export function normalizePlans(plans: Plan[] | null | undefined): Plan[] {
  const rows = (Array.isArray(plans) ? plans : [])
    .map((plan) => ({ target: Math.trunc(num(plan?.target) ?? 0), rate: num(plan?.rate) ?? 0 }))
    .filter((plan) => Number.isFinite(plan.target) && plan.target > 0)
    .filter((plan) => Number.isFinite(plan.rate) && plan.rate >= 0 && plan.rate <= 100)
    .sort((a, b) => a.target - b.target);

  const unique: Plan[] = [];
  for (const plan of rows) {
    const at = unique.findIndex((item) => item.target === plan.target);
    if (at >= 0) unique[at] = plan;
    else unique.push(plan);
  }
  return unique;
}

export function normalizeSettings(settings: CommissionSettings): CommissionSettings {
  return {
    welcome_deals: Math.max(0, Math.trunc(num(settings.welcome_deals) ?? DEFAULT_SETTINGS.welcome_deals)),
    welcome_rate: Math.min(100, Math.max(0, num(settings.welcome_rate) ?? DEFAULT_SETTINGS.welcome_rate)),
    base_rate: Math.min(100, Math.max(0, num(settings.base_rate) ?? DEFAULT_SETTINGS.base_rate)),
    plans: normalizePlans(settings.plans),
    currency: (settings.currency || 'EGP').toUpperCase().slice(0, 6),
    inactivity_months: Math.max(0, Math.trunc(num(settings.inactivity_months) ?? DEFAULT_SETTINGS.inactivity_months)),
    message_templates: {
      ar: String(settings.message_templates?.ar ?? ''),
      en: String(settings.message_templates?.en ?? ''),
    },
    admin_message_templates: {
      ar: String(settings.admin_message_templates?.ar ?? ''),
      en: String(settings.admin_message_templates?.en ?? ''),
    },
    vip_label: {
      ar: String(settings.vip_label?.ar ?? ''),
      en: String(settings.vip_label?.en ?? ''),
    },
    approval_message: String(settings.approval_message || '').trim() ? String(settings.approval_message) : DEFAULT_APPROVAL_MESSAGE,
  };
}

/** Month key (YYYY-MM) in the business timezone. */
export function monthKey(date: Date): string {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: BUSINESS_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
  }).formatToParts(date);
  const year = parts.find((part) => part.type === 'year')?.value ?? '1970';
  const month = parts.find((part) => part.type === 'month')?.value ?? '01';
  return `${year}-${month}`;
}

export function previousMonthKey(key: string): string {
  const [year, month] = key.split('-').map(Number);
  const date = new Date(Date.UTC(year, (month || 1) - 1, 1));
  date.setUTCMonth(date.getUTCMonth() - 1);
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}`;
}

function closedInMonth(closedDeals: ClosedDeal[], key: string): number {
  return closedDeals.filter((deal) => {
    if (!deal.closed_at) return false;
    const time = new Date(deal.closed_at);
    return !Number.isNaN(time.getTime()) && monthKey(time) === key;
  }).length;
}

export function planForDeals(plans: Plan[], deals: number): Plan | null {
  let current: Plan | null = null;
  for (const plan of plans) if (deals >= plan.target) current = plan;
  return current;
}

export function nextPlanAfter(plans: Plan[], plan: Plan | null): Plan | null {
  const floor = plan ? plan.target : 0;
  return plans.find((item) => item.target > floor) ?? null;
}

/**
 * The rate for the next deal.
 *
 * - The first `welcome_deals` closed deals are at the welcome rate.
 * - After that the rate is the partner's plan for this month.
 * - A month's plan is decided by last month's closed deals: hit a plan target and
 *   the partner is on that plan; fall below the lowest target and they are back on
 *   the base rate. The plan is re-read every month, so it moves up or down.
 */
export function rateForDeal(context: CommissionContext): RateResult {
  const settings = normalizeSettings(context.settings);
  const now = context.now ?? new Date();
  const closedDeals = context.closedDeals;

  const currentMonth = monthKey(now);
  const lastMonth = previousMonthKey(currentMonth);
  const lastMonthDeals = closedInMonth(closedDeals, lastMonth);
  const monthDeals = closedInMonth(closedDeals, currentMonth);

  const plan = planForDeals(settings.plans, lastMonthDeals);
  const nextPlan = nextPlanAfter(settings.plans, plan);
  const monthTarget = plan?.target ?? nextPlan?.target ?? null;
  const monthPercent =
    monthTarget && monthTarget > 0 ? Math.min(100, Math.round((monthDeals / monthTarget) * 100)) : null;
  const welcomeLeft = Math.max(0, settings.welcome_deals - closedDeals.length);

  // Nothing closed for the whole inactivity window: the partner drops to the base rate.
  let inactive = false;
  if (settings.inactivity_months > 0 && closedDeals.length > 0) {
    // The window is "this month plus the N-1 months before it": a deal closed
    // this month keeps the partner active, which is what "no deals for 2 months"
    // is supposed to mean.
    let quiet = closedInMonth(closedDeals, currentMonth) === 0;
    let key = currentMonth;
    for (let i = 0; quiet && i < settings.inactivity_months - 1; i += 1) {
      key = previousMonthKey(key);
      if (closedInMonth(closedDeals, key) > 0) quiet = false;
    }
    inactive = quiet;
  }

  const base = { plan, nextPlan, monthDeals, monthTarget, monthPercent, welcomeLeft, lastMonthDeals, inactive };

  const override = num(context.override);
  if (override !== null) return { ...base, rate: override, kind: 'override' };
  if (welcomeLeft > 0) return { ...base, rate: settings.welcome_rate, kind: 'welcome' };
  if (inactive) return { ...base, rate: settings.base_rate, kind: 'inactive' };
  if (plan) return { ...base, rate: plan.rate, kind: 'plan' };
  return { ...base, rate: settings.base_rate, kind: 'base' };
}

export function commissionAmount(value: number | null, rate: number | null): number | null {
  const amount = num(value);
  const percent = num(rate);
  if (amount === null || percent === null) return null;
  return Math.round(amount * percent) / 100;
}

/** The next deals of a brand new partner: the welcome rate, then the base rate. */
export function rateSequencePreview(
  settings: CommissionSettings,
  override: number | null,
  closedDeals: ClosedDeal[],
  count = 6
): { index: number; rate: number; kind: RateKind }[] {
  const normalized = normalizeSettings(settings);
  const deals = [...closedDeals];
  const startIndex = deals.length;
  const out: { index: number; rate: number; kind: RateKind }[] = [];

  for (let i = 0; i < count; i += 1) {
    const result = rateForDeal({ settings: normalized, override, closedDeals: deals });
    out.push({ index: startIndex + i + 1, rate: result.rate, kind: result.kind });
    deals.push({ value: null, closed_at: new Date().toISOString() });
  }
  return out;
}
