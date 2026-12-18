import { cookies } from 'next/headers';
import { defaultLocale, isLocale, messages, type Locale, type Messages } from './i18n';

export async function getLocale(): Promise<Locale> {
  const jar = await cookies();
  const value = jar.get('locale')?.value;
  return isLocale(value) ? value : defaultLocale;
}

export async function getMessages(): Promise<{ locale: Locale; m: Messages }> {
  const locale = await getLocale();
  return { locale, m: messages[locale] };
}


export type { Locale, Messages };
