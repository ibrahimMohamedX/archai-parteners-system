import Link from 'next/link';
import { Brand } from '@/components/brand';
import { ResetPasswordForm } from '@/components/password-forms';
import { getMessages } from '@/lib/i18n-server';

export const dynamic = 'force-dynamic';

export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ email?: string }>;
}) {
  const { email } = await searchParams;
  const { m } = await getMessages();

  return (
    <div className="center-page">
      <div className="auth-card">
        <div className="auth-head">
          <Brand sub={m.brand.sub} />
          <h1>{m.reset.resetTitle}</h1>
          <p>{m.reset.resetSub}</p>
        </div>
        <ResetPasswordForm m={m} email={email || ''} />
        <Link className="link-quiet" href="/login">
          {m.reset.backToLogin}
        </Link>
      </div>
    </div>
  );
}
