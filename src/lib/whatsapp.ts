import type { Locale } from './i18n';

export function whatsappNumber(): string {
  return (process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || '201036828698').replace(/\D/g, '');
}

/** Placeholders the admin can drop into the message template. */
export const TEMPLATE_VARS = [
  'partner',
  'partnerPhone',
  'code',
  'leadName',
  'leadPhone',
  'project',
  'directLine',
  'admin',
] as const;

export type TemplateVar = (typeof TEMPLATE_VARS)[number];

export const DEFAULT_TEMPLATES: Record<Locale, string> = {
  ar: [
    'مرحباً أراكي',
    'جاي عن طريق الشريك: {partner} — {partnerPhone} — كود {code}',
    'الاسم: {leadName}',
    'الموبايل: {leadPhone}',
    'المشروع: {project}',
  ].join('\n'),
  en: [
    'Hello Archai',
    'Referred by partner: {partner} — {partnerPhone} — code {code}',
    'Name: {leadName}',
    'Phone: {leadPhone}',
    'Project: {project}',
  ].join('\n'),
};

/** A lead that arrived through an admin gets its own wording, saying who sent it. */
export const DEFAULT_ADMIN_TEMPLATES: Record<Locale, string> = {
  ar: [
    'مرحباً أراكي',
    'العميل ده جاي عن طريق الأدمن: {admin} — كود {code}',
    'عميل مميز عندنا، يا ريت نستقبله بسرعة.',
    'الاسم: {leadName}',
    'الموبايل: {leadPhone}',
    'المشروع: {project}',
  ].join('\n'),
  en: [
    'Hello Archai',
    'This client came through the admin: {admin} — code {code}',
    'A distinguished client for us, please pick it up quickly.',
    'Name: {leadName}',
    'Phone: {leadPhone}',
    'Project: {project}',
  ].join('\n'),
};

/** The badge shown on an admin-origin lead; the admin can change it in settings. */
export const DEFAULT_VIP_LABEL: Record<Locale, string> = { ar: 'مميز', en: 'Featured' };

export type MessageTemplates = Record<Locale, string>;

/**
 * Characters that cannot survive every hop (astral-plane symbols such as emoji)
 * are dropped, so a message can never reach WhatsApp with a broken glyph.
 */
function sanitize(text: string): string {
  return text
    .replace(/\uFFFD/g, '')
    .replace(/[\u{10000}-\u{10FFFF}]/gu, '')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/** A value goes into one line of a message: no newlines, no control characters. */
function cleanValue(value: string): string {
  return String(value)
    .replace(/[\u0000-\u001F\u007F-\u009F\u200B-\u200F\u202A-\u202E\u2066-\u2069]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 400);
}

export function renderTemplate(template: string, values: Partial<Record<TemplateVar, string>>): string {
  const filled = template.replace(/\{(\w+)\}/g, (match, key: string) => {
    if (!TEMPLATE_VARS.includes(key as TemplateVar)) return match;
    const value = values[key as TemplateVar];
    return value === undefined || value === null ? '' : cleanValue(String(value));
  });
  return sanitize(filled);
}

type LeadMessage = {
  locale: Locale;
  templates?: Partial<MessageTemplates> | null;
  /** Set when the lead arrived through an admin's link rather than a partner's. */
  admin?: boolean;
  adminTemplates?: Partial<MessageTemplates> | null;
  adminName?: string | null;
  partnerName: string;
  partnerPhone?: string | null;
  code: string;
  leadName: string;
  phone: string;
  description: string;
  direct?: boolean;
};

export function buildLeadMessage(input: LeadMessage): string {
  const { locale, templates, partnerName, partnerPhone, code, leadName, phone, description, direct } = input;
  const admin = Boolean(input.admin);
  const template = admin
    ? input.adminTemplates?.[locale] || DEFAULT_ADMIN_TEMPLATES[locale]
    : templates?.[locale] || DEFAULT_TEMPLATES[locale];
  const project = description.trim();

  const values: Partial<Record<TemplateVar, string>> = {
    partner: partnerName,
    partnerPhone: partnerPhone ? String(partnerPhone) : '',
    code: code.toUpperCase(),
    leadName,
    leadPhone: phone,
    project: project || (locale === 'en' ? 'not specified' : 'مش محدد'),
    directLine: locale === 'en' ? 'I would like to talk now.' : 'عايز أتكلم على طول.',
    admin: input.adminName || partnerName,
  };

  const text = renderTemplate(template, values);
  return direct ? sanitize(`${text}\n${values.directLine ?? ''}`) : text;
}

export function whatsappLink(text: string): string {
  return `https://wa.me/${whatsappNumber()}?text=${encodeURIComponent(text)}`;
}

export function phoneToWhatsApp(phone: string): string {
  const digits = (phone || '').replace(/\D/g, '');
  if (digits.startsWith('0')) return `20${digits.slice(1)}`;
  if (digits.startsWith('20')) return digits;
  return digits;
}

export function buildDirectMessage(input: {
  locale: Locale;
  templates?: Partial<MessageTemplates> | null;
  partnerName: string;
  partnerPhone?: string | null;
  code: string;
}): string {
  const { locale, templates, partnerName, partnerPhone, code } = input;
  const template = templates?.[locale] || DEFAULT_TEMPLATES[locale];
  const text = renderTemplate(template, {
    partner: partnerName,
    partnerPhone: partnerPhone ? String(partnerPhone) : '',
    code: code.toUpperCase(),
    leadName: '',
    leadPhone: '',
    project: '',
  });
  const line = locale === 'en' ? 'I would like to talk.' : 'عايز أتكلم على طول.';
  return sanitize(`${text}\n${line}`);
}
