import { redirect } from 'next/navigation';
import { Brand } from '@/components/brand';
import { SetupForm } from '@/components/auth-forms';
import { getMessages } from '@/lib/i18n-server';
import { countUsers } from '@/lib/queries';

export const dynamic = 'force-dynamic';

export default async function SetupPage() {
  const total = await countUsers();
  if (total > 0) redirect('/login');

  const { m } = await getMessages();

  return (
    <div className="center-page">
      <div className="auth-card">
        <Brand sub={m.brand.sub} />
        <div className="auth-head">
          <h1>{m.setup.title}</h1>
          <p>{m.setup.subtitle}</p>
        </div>
        <SetupForm m={m} />
      </div>
    </div>
  );
}
