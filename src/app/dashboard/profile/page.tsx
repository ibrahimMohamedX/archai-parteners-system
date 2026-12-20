import { requireUser } from '@/lib/auth';
import { getMessages } from '@/lib/i18n-server';
import { one } from '@/lib/db';
import { ProfileDetailsForm, ProfilePasswordForm } from '@/components/profile-forms';

export const dynamic = 'force-dynamic';

export default async function ProfilePage() {
  const user = await requireUser();
  const { m } = await getMessages();

  const partner = user.partnerId
    ? await one<{ name: string; phone: string; email: string | null; facebook: string | null; code: string }>(
        'select name, phone, email, facebook, code from partners where id = $1',
        [user.partnerId]
      )
    : null;

  const accountEmail = await one<{ email: string }>('select email from users where id = $1', [user.id]);

  return (
    <>
      <div className="page-head">
        <div>
          <span className="eyebrow">{m.profile.title}</span>
          <h1 style={{ marginTop: 8 }}>{m.profile.title}</h1>
          <p>{m.profile.sub}</p>
        </div>
      </div>

      {partner ? (
        <div className="partner-detail">
          <section className="card" style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div className="created-row">
              <span className="muted">{m.setup.name}</span>
              <span>{partner.name}</span>
            </div>
            <div className="created-row">
              <span className="muted">{m.apply.phone}</span>
              <span dir="ltr">{partner.phone}</span>
            </div>
            <div className="created-row">
              <span className="muted">{m.profile.myCode}</span>
              <code dir="ltr">{partner.code.toUpperCase()}</code>
            </div>
            <ProfileDetailsForm m={m} email={partner.email} facebook={partner.facebook} />
          </section>
          <ProfilePasswordForm m={m} hasEmail={Boolean(partner.email || accountEmail?.email)} />
        </div>
      ) : (
        <section className="card" style={{ padding: 20 }}>
          <ProfilePasswordForm m={m} hasEmail={Boolean(accountEmail?.email)} />
        </section>
      )}
    </>
  );
}
