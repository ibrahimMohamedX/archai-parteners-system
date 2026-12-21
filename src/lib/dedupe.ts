import { q } from './db';

export type DuplicateField = 'email' | 'phone' | 'facebook';

/** Digits only, and the last nine of them, so 01055556666, +201055556666 and 1055556666 compare equal. */
export function phoneKey(value: string | null | undefined): string {
  const digits = String(value || '').replace(/[^0-9]/g, '');
  return digits.slice(-9);
}

export function emailKey(value: string | null | undefined): string {
  return String(value || '').trim().toLowerCase();
}

/** facebook.com/Name/, https://www.facebook.com/Name?ref=x and m.facebook.com/Name all become "name". */
export function facebookKey(value: string | null | undefined): string {
  const raw = String(value || '').trim().toLowerCase();
  if (!raw) return '';
  const withoutProtocol = raw.replace(/^https?:\/\//, '').replace(/^www\./, '').replace(/^m\./, '');
  const [path] = withoutProtocol.split(/[?#]/);
  return path.replace(/\/+$/, '').replace(/^facebook\.com\//, '').replace(/^profile\.php\?id=/, '');
}

type Candidate = { email: string | null; phone: string | null; facebook: string | null };

/**
 * Which field, if any, already exists on another application or partner.
 * Both tables are small (a partner programme, not a marketplace), so this reads them
 * whole rather than building a normalised index; revisit if either grows large.
 */
export async function findDuplicate(input: {
  email?: string | null;
  phone?: string | null;
  facebook?: string | null;
  /** The partner being edited, so its own values do not count as a clash. */
  excludePartnerId?: string | null;
}): Promise<DuplicateField | null> {
  const rows = await q<Candidate>(
    `select email, phone, facebook from partners where ($1::uuid is null or id <> $1::uuid)
     union all
     select email, phone, facebook from partner_applications`,
    [input.excludePartnerId || null]
  );

  const email = emailKey(input.email);
  const phone = phoneKey(input.phone);
  const facebook = facebookKey(input.facebook);

  if (email && rows.some((row) => emailKey(row.email) === email)) return 'email';
  if (phone && phone.length >= 8 && rows.some((row) => phoneKey(row.phone) === phone)) return 'phone';
  if (facebook && rows.some((row) => facebookKey(row.facebook) === facebook)) return 'facebook';
  return null;
}
