import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { Brand } from '@/components/brand';
import { LangToggle, ThemeToggle } from '@/components/toggles';
import { getMessages } from '@/lib/i18n-server';
import { getTheme } from '@/lib/theme';

export default async function NotFound() {
  const { locale, m } = await getMessages();
  const theme = await getTheme();
  const themeLabels =
    locale === 'ar'
      ? { light: 'فاتح', dark: 'داكن', system: 'النظام' }
      : { light: 'Light', dark: 'Dark', system: 'System' };

  return (
    <div className="center-page">
      <main className="auth-card">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
          <Brand sub={m.brand.sub} />
          <div style={{ display: 'flex', gap: 6 }}>
            <LangToggle current={locale} labels={{ ar: 'عربي', en: 'EN' }} />
            <ThemeToggle current={theme} labels={themeLabels} />
          </div>
        </div>
        <div className="auth-head">
          <h1>{m.notFound.title}</h1>
          <p>{m.notFound.sub}</p>
        </div>
        <Link className="btn btn-primary btn-full" href="/">
          <ArrowRight size={16} className="rtl-flip" />
          {m.notFound.home}
        </Link>
        <div className="auth-foot">
          <Link className="link-quiet" href="/login">
            {m.login.title}
          </Link>
        </div>
      </main>
    </div>
  );
}
