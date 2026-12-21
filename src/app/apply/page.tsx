import Link from 'next/link';
import { Brand } from '@/components/brand';
import { ApplyForm } from '@/components/apply-form';
import { getMessages } from '@/lib/i18n-server';

export const dynamic = 'force-dynamic';

export default async function ApplyPage() {
  const { m } = await getMessages();

  return (
    <main className="center-page">
      <div className="auth-card">
        <div className="auth-head">
          <Brand sub={m.brand.sub} />
          <h1>{m.apply.title}</h1>
          <p>{m.apply.sub}</p>
        </div>
        <ApplyForm m={m} />
        <Link className="link-quiet" href="/">
          {m.login.backHome}
        </Link>
      </div>
    </main>
  );
}
