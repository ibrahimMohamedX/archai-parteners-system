import { requireUser } from '@/lib/auth';
import { getMessages } from '@/lib/i18n-server';
import { one } from '@/lib/db';
import { AdminProfileForm, ProfileDetailsForm, ProfilePasswordForm } from '@/components/profile-forms';

export const dynamic = 'force-dynamic';

export default async function ProfilePage() {
  const user = await requireUser();
  const { m } = await getMessages();

  const partner = user.partnerId
    ? await one<{
        name: string;
        phone: string;
        email: string | null;
        facebook: string | null;
        faculty: string | null;
        university: string | null;
        password_change_allowed: boolean;
        code: string;
      }>(
        'select name, phone, email, facebook, faculty, university, password_change_allowed, code from partners where id = $1',
        [user.partnerId]
      )
    : null;

  const accountEmail = await one<{
    email: string;
    phone: string | null;
    facebook: string | null;
    faculty: string | null;
    university: string | null;
  }>('select email, phone, facebook, faculty, university from users where id = $1', [user.id]);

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
            <ProfileDetailsForm
              m={m}
              email={partner.email}
              facebook={partner.facebook}
              faculty={partner.faculty}
              university={partner.university}
            />
          </section>
          {partner.password_change_allowed ? (
            <ProfilePasswordForm m={m} hasEmail={Boolean(partner.email || accountEmail?.email)} />
          ) : (
            <section className="card" style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 10 }}>
              <h2 style={{ fontSize: 16 }}>{m.profile.passwordTitle}</h2>
              <p className="form-note">{m.profile.passwordLocked}</p>
            </section>
          )}
        </div>
      ) : (
        <div className="partner-detail">
          <section className="card" style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div>
              <h2 style={{ fontSize: 17 }}>{m.profile.adminTitle}</h2>
              <p className="form-note" style={{ marginTop: 6 }}>
                {m.profile.adminSub}
              </p>
            </div>
            <AdminProfileForm
              m={m}
              user={{
                name: user.name,
                email: accountEmail?.email || user.email,
                phone: accountEmail?.phone || null,
                facebook: accountEmail?.facebook || null,
                faculty: accountEmail?.faculty || null,
                university: accountEmail?.university || null,
              }}
            />
          </section>
          <section className="card" style={{ padding: 20 }}>
            <ProfilePasswordForm m={m} hasEmail={Boolean(accountEmail?.email)} />
          </section>
        </div>
      )}
    </>
  );
}
