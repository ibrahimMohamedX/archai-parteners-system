import { requireUser } from '@/lib/auth';
import { getMessages } from '@/lib/i18n-server';
import { one } from '@/lib/db';
import { AdminProfileForm, ProfileDetailsForm, ProfilePasswordForm } from '@/components/profile-forms';
import { ensureAdminCode } from '@/lib/admin-codes';
import { CopyButton } from '@/components/copy-button';
import { siteOrigin } from '@/lib/origin';
import { getSettings, partnerCommissionContext } from '@/lib/projects';
import { rateForDeal } from '@/lib/commission';
import { formatNumber } from '@/lib/format';

export const dynamic = 'force-dynamic';

export default async function ProfilePage() {
  const user = await requireUser();
  const { locale, m } = await getMessages();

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

  // An admin has his own referral code and link, exactly like a partner.
  const adminCode = user.partnerId ? null : await ensureAdminCode(user.id, user.name);
  const siteUrl = adminCode ? await siteOrigin() : null;

  // A partner should be able to see what they earn without opening a project.
  const commission = user.partnerId ? rateForDeal(await partnerCommissionContext(user.partnerId)) : null;
  const settings = user.partnerId ? await getSettings() : null;

  return (
    <>
      <div className="page-head">
        <div>
          <h1>{m.profile.title}</h1>
          <p>{m.profile.sub}</p>
        </div>
      </div>

      {commission ? (
        <section className="card" style={{ padding: 18, display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
          <div className="grow">
            <b>{m.projects.currentRate}</b>
            <p className="muted" style={{ fontSize: 13, marginTop: 4 }}>
              {commission.kind === 'inactive' && settings
                ? m.projects.inactiveNote.replace('{n}', formatNumber(settings.inactivity_months, locale))
                : m.projects.rateNote}
            </p>
          </div>
          <strong dir="ltr" style={{ fontSize: 26 }}>{formatNumber(commission.rate, locale)}%</strong>
        </section>
      ) : null}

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
            {adminCode && siteUrl ? (
              <div style={{ border: '1px solid var(--border)', borderRadius: 12, padding: 14, display: 'flex', gap: 14, alignItems: 'center', flexWrap: 'wrap' }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/api/qr/${adminCode}`} alt={`QR ${adminCode.toUpperCase()}`} width={72} height={72} />
                <div className="grow">
                  <div className="muted" style={{ fontSize: 12 }}>{m.admins.code}</div>
                  <b dir="ltr">{adminCode.toUpperCase()}</b>
                  <div className="muted" style={{ fontSize: 12, marginTop: 6 }}>{m.dash.linkHint}</div>
                  <a dir="ltr" href={`${siteUrl}/r/${adminCode}`} style={{ fontSize: 12 }}>
                    {siteUrl}/r/{adminCode}
                  </a>
                </div>
                <CopyButton value={`${siteUrl}/r/${adminCode}`} label={m.common.copy} copiedLabel={m.common.copied} />
              </div>
            ) : null}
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
