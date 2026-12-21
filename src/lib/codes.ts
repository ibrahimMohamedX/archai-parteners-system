import { one } from './db';

const ALPHABET = '23456789abcdefghjkmnpqrstuvwxyz';

function randomSuffix(length = 4): string {
  let out = '';
  for (let i = 0; i < length; i += 1) {
    out += ALPHABET[Math.floor(Math.random() * ALPHABET.length)];
  }
  return out;
}

const ARABIC_MAP: Record<string, string> = {
  ا: 'a', أ: 'a', إ: 'i', آ: 'a', ب: 'b', ت: 't', ث: 'th', ج: 'j', ح: 'h', خ: 'kh',
  د: 'd', ذ: 'dh', ر: 'r', ز: 'z', س: 's', ش: 'sh', ص: 's', ض: 'd', ط: 't', ظ: 'z',
  ع: 'a', غ: 'gh', ف: 'f', ق: 'q', ك: 'k', ل: 'l', م: 'm', ن: 'n', ه: 'h', و: 'w',
  ي: 'y', ى: 'a', ة: 'a', ء: '', ئ: 'y', ؤ: 'w', ' ': ' ',
};

export function transliterate(name: string): string {
  return name
    .split('')
    .map((char) => (char in ARABIC_MAP ? ARABIC_MAP[char] : char))
    .join('');
}

export function baseSlug(name: string): string {
  const words = transliterate(name)
    .toLowerCase()
    .replace(/[^a-z0-9\s-]+/g, ' ')
    .split(/\s+/)
    .filter(Boolean);
  // The first name alone reads better than the whole string ("sara" not "sara-altst").
  const first = words[0] || '';
  const candidate = (first.length >= 3 ? first : words.join('-')).slice(0, 12).replace(/-+$/g, '');
  return candidate || 'partner';
}

export async function uniqueCode(name: string): Promise<string> {
  const base = baseSlug(name);
  for (let attempt = 0; attempt < 8; attempt += 1) {
    const code = `${base}-${randomSuffix(6)}`;
    const existing = await one<{ id: string }>('select id from partners where lower(code) = lower($1)', [code]);
    if (!existing) return code;
  }
  return `${base}-${randomSuffix(8)}`;
}

export function tempPassword(): string {
  return `ar-${randomSuffix(6)}`;
}

export function normalizePhone(input: string): string {
  const digits = (input || '').replace(/[^\d+]/g, '');
  if (digits.startsWith('+20')) return `0${digits.slice(3)}`;
  if (digits.startsWith('0020')) return `0${digits.slice(4)}`;
  if (digits.startsWith('20') && digits.length === 12) return `0${digits.slice(2)}`;
  return digits.replace(/^\+/, '');
}
