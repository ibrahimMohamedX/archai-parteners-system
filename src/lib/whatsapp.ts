import type { Locale } from './i18n';

export function whatsappNumber(): string {
  return (process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || '201036828698').replace(/\D/g, '');
}

type LeadMessage = {
  locale: Locale;
  partnerName: string;
  partnerPhone?: string | null;
  code: string;
  leadName: string;
  phone: string;
  description: string;
  direct?: boolean;
};

function partnerLine(locale: Locale, partnerName: string, partnerPhone: string | null | undefined, code: string): string {
  const detail = partnerPhone ? ` — ${partnerPhone}` : '';
  if (locale === 'en') return `Referred by partner: ${partnerName}${detail} — code ${code.toUpperCase()}`;
  return `جاي عن طريق الشريك: ${partnerName}${detail} — كود ${code.toUpperCase()}`;
}

export function buildLeadMessage(input: LeadMessage): string {
  const { locale, partnerName, partnerPhone, code, leadName, phone, description, direct } = input;
  const project = description.trim();

  if (direct) {
    if (locale === 'en') {
      return [
        'Hello Archai 👋',
        partnerLine(locale, partnerName, partnerPhone, code),
        `Name: ${leadName}`,
        `Phone: ${phone}`,
        'I would like to talk now.',
      ].join('\n');
    }
    return [
      'مرحباً أراكي 👋',
      partnerLine(locale, partnerName, partnerPhone, code),
      `الاسم: ${leadName}`,
      `الموبايل: ${phone}`,
      'عايز أتكلم على طول.',
    ].join('\n');
  }

  if (locale === 'en') {
    return [
      'Hello Archai 👋',
      partnerLine(locale, partnerName, partnerPhone, code),
      `Name: ${leadName}`,
      `Phone: ${phone}`,
      `Project: ${project || 'not specified'}`,
    ].join('\n');
  }

  return [
    'مرحباً أراكي 👋',
    partnerLine(locale, partnerName, partnerPhone, code),
    `الاسم: ${leadName}`,
    `الموبايل: ${phone}`,
    `المشروع: ${project || 'مش محدد'}`,
  ].join('\n');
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
  partnerName: string;
  partnerPhone?: string | null;
  code: string;
}): string {
  const { locale, partnerName, partnerPhone, code } = input;
  if (locale === 'en') {
    return ['Hello Archai 👋', partnerLine(locale, partnerName, partnerPhone, code), 'I would like to talk.'].join('\n');
  }
  return ['مرحباً أراكي 👋', partnerLine(locale, partnerName, partnerPhone, code), 'عايز أتكلم على طول.'].join('\n');
}
