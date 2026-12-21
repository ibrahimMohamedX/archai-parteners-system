import type { Metadata } from 'next';
import './globals.css';
import { dir } from '@/lib/i18n';
import { getLocale, getMessages } from '@/lib/i18n-server';
import { getTheme } from '@/lib/theme';
import { DialogBehaviour } from '@/components/dialog-behaviour';

export async function generateMetadata(): Promise<Metadata> {
  const { m } = await getMessages();
  return {
    title: m.meta.title,
    description: m.meta.description,
    applicationName: 'Archai Partners',
  };
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const locale = await getLocale();
  const theme = await getTheme();

  return (
    <html lang={locale} dir={dir(locale)} data-theme={theme} suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://wa.me" />
        <link rel="stylesheet" href="/fonts/fonts.css" />
        {/* The hero text reflows when Cairo swaps in; fetch the Arabic faces first. */}
        <link
          rel="preload"
          as="font"
          type="font/woff2"
          crossOrigin="anonymous"
          href="/fonts/SLXVc1nY6HkvangtZmpQdkhzfH5lkSscQyyS4J0.woff2"
        />
        <meta name="theme-color" content={theme === 'dark' ? '#07080b' : '#f4f4f8'} />
      </head>
      <body>
        <DialogBehaviour />
        {children}
      </body>
    </html>
  );
}
