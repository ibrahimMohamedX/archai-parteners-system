import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ArrowRight } from 'lucide-react';
import { Brand } from '@/components/brand';
import { LoginForm } from '@/components/auth-forms';
import { LangToggle, ThemeToggle } from '@/components/toggles';
import { getSessionUser } from '@/lib/auth';
import { getMessages } from '@/lib/i18n-server';
import { getTheme } from '@/lib/theme';
import { countUsers } from '@/lib/queries';

export const dynamic = 'force-dynamic';

export default async function LoginPage({ searchParams }: { searchParams?: Promise<{ expired?: string; reset?: string }> }) {
  const flags = (await searchParams) || {};
  const user = await getSessionUser();
  if (user) redirect('/dashboard');

  const total = await countUsers();
  if (total === 0) redirect('/setup');

  const { locale, m } = await getMessages();
  const theme = await getTheme();
  const themeLabels =
    locale === 'ar' ? { light: 'فاتح', dark: 'داكن', system: 'النظام' } : { light: 'Light', dark: 'Dark', system: 'System' };

  return (
    <main className="center-page">
      <div className="auth-card">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
          <Brand sub={m.brand.sub} />
          <div style={{ display: 'flex', gap: 6 }}>
            <LangToggle current={locale} labels={{ ar: 'عربي', en: 'EN' }} />
            <ThemeToggle current={theme} labels={themeLabels} />
          </div>
        </div>
        <div className="auth-head">
          <h1>{m.login.title}</h1>
          <p>{m.login.subtitle}</p>
        </div>
        {flags.expired ? <div className="form-note" style={{ marginBottom: 12 }}>{m.login.sessionEnded}</div> : null}
        {flags.reset ? <div className="form-note" style={{ marginBottom: 12 }}>{m.reset.done}</div> : null}
        <LoginForm m={m} />
        <div className="auth-foot">
          <Link className="link-quiet" href="/">
            <ArrowRight size={14} className="rtl-flip" />
            {m.login.backHome}
          </Link>
        </div>
      </div>
    </main>
  );
}
