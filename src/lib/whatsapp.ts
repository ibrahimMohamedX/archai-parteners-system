import type { Locale } from './i18n';
import { internationalNumber } from './phone';

export function whatsappNumber(): string {
  const raw = (process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || '201036828698').replace(/\D/g, '');
  return internationalNumber(raw) || raw;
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
  return internationalNumber(phone);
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

/** The first name, or the first two names when the applicant gave more than one. */
const COMPOUND_PREFIXES = ['عبد', 'منه', 'منة', 'ام', 'أم', 'ابو', 'أبو', 'ابا', 'آل', 'بن'];

/**
 * The name a partner is greeted by: the first name, or the first two when the
 * first word cannot stand alone (عبد الرحمن، منة الله) or is a single letter.
 */
export function shortName(fullName: string): string {
  const parts = String(fullName || '').trim().split(/\s+/).filter(Boolean);
  if (parts.length < 2) return parts[0] || '';
  const first = parts[0];
  const ambiguous = first.length < 2 || COMPOUND_PREFIXES.includes(first.replace(/[\u064B-\u0652]/g, ''));
  return ambiguous ? parts.slice(0, 2).join(' ') : first;
}

/** The login address the approval message points the new partner at. */
export const APPROVAL_LOGIN_URL = 'https://archai-partners.vercel.app/login';

/** Placeholders the admin can drop into the approval message. */
export const APPROVAL_VARS = ['name', 'email', 'password', 'link'] as const;
export type ApprovalVar = (typeof APPROVAL_VARS)[number];

/**
 * The message the admin sends a partner the moment the application is approved.
 * The owner's wording, word for word, including the emoji and the blank lines.
 */
export const DEFAULT_APPROVAL_MESSAGE = [
  'اهلا {name}',
  '',
  'طلبك اتقبل وانت بقيت شريك رسمي معانا في Archai Solutions. اهلا بيك في الفريق❤️',
  '',
  'دي بيانات الدخول بتاعتك:',
  '',
  'الايميل: {email}',
  'الباسورد: {password}',
  '',
  'وتقدر تدخل برقم الموبايل بتاعك برضه.',
  '',
  'ادخل من هنا:',
  '',
  '{link}',
  '',
  'اول ما تدخل هتلاقي لينكك و QR جاهزين مستنيينك. انسخ اللينك وابعته لاي حد محتاج شغل. واي عميل يدخل من لينكك بيتسجل باسمك وتقدر تتابعه وتشوف حالته في صفحة الليدز',
  '',
  'اي حاجة مش واضحة كلمني هنا وانا معاك على طول❤️',
].join('\n');

/** Sample values the settings preview fills the approval message with. */
export const APPROVAL_SAMPLE: Record<ApprovalVar, string> = {
  name: 'سارة',
  email: 'sara-qw5s@archai.partners',
  password: 'ar-x7k2md',
  link: APPROVAL_LOGIN_URL,
};

/** Emoji in the admin's own approval message are kept; only unreadable bytes and stray blanks go. */
function cleanApproval(text: string): string {
  return text
    .replace(/\r\n?/g, '\n')
    .replace(/\uFFFD/g, '')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{4,}/g, '\n\n\n')
    .trim();
}

/** Fill the approval message from a saved template, keeping the owner's line breaks. */
export function renderApprovalMessage(
  template: string | null | undefined,
  values: Partial<Record<ApprovalVar, string>>
): string {
  const source = String(template || '').trim() ? String(template) : DEFAULT_APPROVAL_MESSAGE;
  const filled = source.replace(/\{(\w+)\}/g, (match, key: string) => {
    if (!APPROVAL_VARS.includes(key as ApprovalVar)) return match;
    const value = values[key as ApprovalVar];
    return value === undefined || value === null ? '' : cleanValue(String(value));
  });
  return cleanApproval(filled);
}

/** The message for one approved partner, built from the saved template. */
export function partnerWelcomeMessage(input: {
  template?: string | null;
  name: string;
  email: string;
  password: string;
}): string {
  return renderApprovalMessage(input.template, {
    name: shortName(input.name),
    email: input.email,
    password: input.password,
    link: APPROVAL_LOGIN_URL,
  });
}

/** wa.me link for any already-rendered message, or null when the number cannot be one. */
export function waLink(phone: string, text: string): string | null {
  const number = phoneToWhatsApp(phone);
  return number ? `https://wa.me/${number}?text=${encodeURIComponent(text)}` : null;
}

/** wa.me wants the number in international form without a plus. */
export function partnerWelcomeLink(input: {
  phone: string;
  name: string;
  email: string;
  password: string;
  template?: string | null;
}): string | null {
  return waLink(input.phone, partnerWelcomeMessage(input));
}
