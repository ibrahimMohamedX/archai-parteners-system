import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Brand } from '@/components/brand';
import { ForgotPasswordForm } from '@/components/password-forms';
import { getMessages } from '@/lib/i18n-server';
import { getSessionUser } from '@/lib/auth';
import { emailConfigured } from '@/lib/email';

export const dynamic = 'force-dynamic';

export default async function ForgotPasswordPage() {
  const session = await getSessionUser();
  if (session) redirect('/dashboard');
  const { m } = await getMessages();

  return (
    <div className="center-page">
      <div className="auth-card">
        <div className="auth-head">
          <Brand sub={m.brand.sub} />
          <h1>{m.reset.title}</h1>
          <p>{m.reset.sub}</p>
        </div>
        <ForgotPasswordForm m={m} emailReady={emailConfigured()} />
        <Link className="link-quiet" href="/login">
          {m.reset.backToLogin}
        </Link>
      </div>
    </div>
  );
}
