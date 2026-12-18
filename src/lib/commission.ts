export type TargetType = 'amount' | 'deals';

export type CommissionSettings = {
  first_deals: number;
  first_rate: number;
  base_rate: number;
  target_type: TargetType;
  target_amount: number | null;
  target_deals: number | null;
  rate_after_target: number | null;
  currency: string;
};

export const DEFAULT_SETTINGS: CommissionSettings = {
  first_deals: 3,
  first_rate: 10,
  base_rate: 5,
  target_type: 'deals',
  target_amount: null,
  target_deals: null,
  rate_after_target: 10,
  currency: 'EGP',
};

export type ClosedDeal = { value: number | null };

export type CommissionContext = {
  settings: CommissionSettings;
  override: number | null;
  closedDeals: ClosedDeal[];
};

export type RateTier = 'override' | 'first' | 'base';

export type RateResult = {
  rate: number;
  tier: RateTier;
  /** Deals already closed inside the current cycle. */
  cyclePosition: number;
  /** Deals left in the high block before the rate drops. */
  dealsLeft: number;
  /** Length of one cycle in deals, when a target is set. */
  cycleLength: number | null;
};

function num(value: unknown): number | null {
  if (value === null || value === undefined || value === '') return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

export function cycleLength(settings: CommissionSettings): number | null {
  if (settings.target_type === 'deals') {
    const target = num(settings.target_deals);
    return target !== null && target > 0 ? Math.trunc(target) : null;
  }
  return null;
}

/** Walks the partner's closed deals in order and returns the state of the current cycle. */
function walkCycle(settings: CommissionSettings, closedDeals: ClosedDeal[]): { position: number; cycleValue: number } {
  const firstDeals = Math.max(0, Math.trunc(num(settings.first_deals) ?? 0));
  const targetDeals = cycleLength(settings);
  const targetAmount = settings.target_type === 'amount' ? num(settings.target_amount) : null;

  let position = 0;
  let cycleValue = 0;

  for (const deal of closedDeals) {
    position += 1;
    cycleValue += num(deal.value) ?? 0;
    if (targetDeals !== null && position >= targetDeals) {
      position = 0;
      cycleValue = 0;
    } else if (targetAmount !== null && targetAmount > 0 && cycleValue >= targetAmount) {
      position = 0;
      cycleValue = 0;
    }
  }

  return { position, cycleValue };
}

/**
 * The rate for the next deal the partner closes.
 * The sequence is: `first_deals` deals at the high rate, then the base rate,
 * until the cycle target is reached, then a new cycle starts at the high rate again.
 */
export function rateForDeal(context: CommissionContext, newValue: number | null = null): RateResult {
  const settings = context.settings;
  const firstDeals = Math.max(0, Math.trunc(num(settings.first_deals) ?? 0));
  const firstRate = num(settings.first_rate) ?? 0;
  const baseRate = num(settings.base_rate) ?? 0;
  const restartRate = num(settings.rate_after_target) ?? firstRate;
  const targetDeals = cycleLength(settings);
  const targetAmount = settings.target_type === 'amount' ? num(settings.target_amount) : null;
  const hasCycle = (targetDeals !== null && targetDeals > 0) || (targetAmount !== null && targetAmount > 0);

  const override = num(context.override);
  if (override !== null) {
    const { position } = walkCycle(settings, context.closedDeals);
    return {
      rate: override,
      tier: 'override',
      cyclePosition: position,
      dealsLeft: 0,
      cycleLength: targetDeals,
    };
  }

  const { position } = walkCycle(settings, context.closedDeals);
  const nextPosition = position + 1;
  const inHighBlock = nextPosition <= firstDeals;
  const highRate = hasCycle ? restartRate : firstRate;
  const rate = inHighBlock ? highRate : baseRate;

  return {
    rate,
    tier: inHighBlock ? 'first' : 'base',
    cyclePosition: position,
    dealsLeft: Math.max(0, firstDeals - position),
    cycleLength: targetDeals,
  };
}

export function commissionAmount(value: number | null, rate: number | null): number | null {
  const amount = num(value);
  const percent = num(rate);
  if (amount === null || percent === null) return null;
  return Math.round(amount * percent) / 100;
}

/** Builds an example of the next deals and their rates, for the settings page. */
export function rateSequencePreview(
  settings: CommissionSettings,
  override: number | null,
  closedDeals: ClosedDeal[],
  count = 8
): { index: number; rate: number; tier: RateTier }[] {
  const out: { index: number; rate: number; tier: RateTier }[] = [];
  const deals = [...closedDeals];
  const startIndex = deals.length;
  for (let i = 0; i < count; i += 1) {
    const result = rateForDeal({ settings, override, closedDeals: deals }, null);
    out.push({ index: startIndex + i + 1, rate: result.rate, tier: result.tier });
    deals.push({ value: null });
  }
  return out;
}
