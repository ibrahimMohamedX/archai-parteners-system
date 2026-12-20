import type { Locale } from './i18n';

const tag = (locale: Locale) => (locale === 'ar' ? 'ar-EG-u-nu-latn' : 'en-GB');

/** The business runs on Cairo time; without this the server's UTC clock can show the wrong day. */
const TIME_ZONE = process.env.NEXT_PUBLIC_TIME_ZONE || 'Africa/Cairo';

export function formatDate(value: string | Date, locale: Locale): string {
  const date = typeof value === 'string' ? new Date(value) : value;
  return new Intl.DateTimeFormat(tag(locale), {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: TIME_ZONE,
  }).format(date);
}

export function formatDateTime(value: string | Date, locale: Locale): string {
  const date = typeof value === 'string' ? new Date(value) : value;
  return new Intl.DateTimeFormat(tag(locale), {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: TIME_ZONE,
  }).format(date);
}

export function formatNumber(value: number, locale: Locale): string {
  return new Intl.NumberFormat(tag(locale)).format(value);
}

export function initials(name: string): string {
  const parts = (name || '').trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return '?';
  if (parts.length === 1) return parts[0].slice(0, 1).toUpperCase();
  return (parts[0].slice(0, 1) + parts[1].slice(0, 1)).toUpperCase();
}

export function relativeDay(value: string, locale: Locale): string {
  const date = new Date(value);
  const now = new Date();
  const diffDays = Math.floor((now.getTime() - date.getTime()) / 86400000);
  if (diffDays <= 0) return locale === 'ar' ? 'النهاردة' : 'today';
  if (diffDays === 1) return locale === 'ar' ? 'امبارح' : 'yesterday';
  if (diffDays < 7) return locale === 'ar' ? `من ${diffDays} يوم` : `${diffDays} days ago`;
  return formatDate(value, locale);
}

/** Hour of day (0-23) in the business timezone, for time-of-day greetings. */
export function hourInZone(date: Date = new Date()): number {
  const parts = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', hour12: false, timeZone: TIME_ZONE }).formatToParts(date);
  const hour = parts.find((part) => part.type === 'hour')?.value ?? '0';
  return Number(hour) % 24;
}

/** yyyy-mm-dd of a timestamp in the business timezone, for date inputs. */
export function isoDay(value: string | Date): string {
  const date = typeof value === 'string' ? new Date(value) : value;
  return new Intl.DateTimeFormat('en-CA', { year: 'numeric', month: '2-digit', day: '2-digit', timeZone: TIME_ZONE }).format(date);
}
