/**
 * One place that turns whatever the admin or a client typed into an Egyptian
 * mobile number. Everything that builds a wa.me link or a tel: link goes through
 * it, so a stored "0100 492 8651", "٠١٠٠٤٩٢٨٦٥١" or "+20 100 492 8651" all end
 * up as the same 12-digit international number, and a number that cannot be one
 * is refused instead of producing a dead link.
 */

const ARABIC_INDIC = /[\u0660-\u0669\u06F0-\u06F9]/;

function toLatinDigits(input: string): string {
  if (!ARABIC_INDIC.test(input)) return input;
  return input.replace(/[\u0660-\u0669\u06F0-\u06F9]/g, (char) => {
    const code = char.codePointAt(0) as number;
    if (code >= 0x0660 && code <= 0x0669) return String(code - 0x0660);
    return String(code - 0x06f0);
  });
}

export type MobileNumber = {
  ok: boolean;
  /** 20 + the 10-digit subscriber number, the form wa.me and tel: want. */
  international: string;
  /** 0 + the 10-digit subscriber number, the form the system stores. */
  local: string;
  /** What was handed in, unchanged, for showing back to a person. */
  stored: string;
};

export function toEgyptMobile(input: string | null | undefined): MobileNumber {
  const stored = String(input ?? '').trim();
  let digits = toLatinDigits(stored).replace(/\D/g, '');
  if (digits.startsWith('00')) digits = digits.slice(2);
  let subscriber = digits;
  if (subscriber.startsWith('20')) subscriber = subscriber.slice(2);
  else if (subscriber.startsWith('0')) subscriber = subscriber.slice(1);
  const ok = /^1[0125]\d{8}$/.test(subscriber);
  return {
    ok,
    international: ok ? `20${subscriber}` : '',
    local: ok ? `0${subscriber}` : '',
    stored,
  };
}

/** The international form, or an empty string when the number cannot be one. */
export function internationalNumber(input: string | null | undefined): string {
  return toEgyptMobile(input).international;
}

/** A tel: href for a stored number, or null when it cannot be dialled. */
export function telHref(input: string | null | undefined): string | null {
  const number = toEgyptMobile(input);
  return number.ok ? `tel:+${number.international}` : null;
}
