import { cookies } from 'next/headers';

export type Theme = 'light' | 'dark' | 'system';
export const themes: Theme[] = ['light', 'dark', 'system'];

export function isTheme(value: unknown): value is Theme {
  return typeof value === 'string' && (themes as string[]).includes(value);
}

export async function getTheme(): Promise<Theme> {
  const jar = await cookies();
  const value = jar.get('theme')?.value;
  return isTheme(value) ? value : 'system';
}
