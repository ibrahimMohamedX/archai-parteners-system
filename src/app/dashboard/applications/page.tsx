import { requireAdmin } from '@/lib/auth';
import { getMessages } from '@/lib/i18n-server';
import { q } from '@/lib/db';
import { formatDateTime } from '@/lib/format';
import { ApplicationActions, type ApplicationRow } from '@/components/application-actions';

export const dynamic = 'force-dynamic';

export default async function ApplicationsPage() {
  await requireAdmin();
  const { locale, m } = await getMessages();

  const applications = await q<ApplicationRow>(
    `select id, name, phone, email, facebook, faculty, university, note, created_at
       from partner_applications
      where status = 'pending'
      order by created_at desc
      limit 50`
  );

  return (
    <>
      <div className="page-head">
        <div>
          <h1>{m.apply.titleAdmin}</h1>
          <p>{m.apply.subAdmin}</p>
        </div>
      </div>

      <section className="card" style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 14 }}>
        {applications.length ? (
          applications.map((application) => (
            <div
              key={application.id}
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'flex-start',
                gap: 12,
                borderTop: '1px solid var(--border)',
                paddingTop: 12,
              }}
            >
              <div style={{ minWidth: 240, flex: 1, display: 'flex', flexDirection: 'column', gap: 6 }}>
                <b>{application.name}</b>
                <dl className="app-detail">
                  <dt>{m.apply.phone}</dt>
                  <dd dir="ltr">{application.phone}</dd>
                  <dt>{m.apply.email}</dt>
                  <dd dir="ltr">{application.email || '—'}</dd>
                  <dt>{m.apply.facebook}</dt>
                  <dd dir="ltr">
                    {application.facebook ? (
                      /^https?:\/\//i.test(application.facebook) ? (
                        <a className="link-quiet" href={application.facebook} target="_blank" rel="noopener noreferrer">
                          {application.facebook}
                        </a>
                      ) : (
                        application.facebook
                      )
                    ) : (
                      '—'
                    )}
                  </dd>
                  <dt>{m.profile.faculty}</dt>
                  <dd>{application.faculty || '—'}</dd>
                  <dt>{m.profile.university}</dt>
                  <dd>{application.university || '—'}</dd>
                  <dt>{m.apply.note}</dt>
                  <dd className="app-note">{application.note || '—'}</dd>
                  <dt>{m.apply.submittedAt}</dt>
                  <dd>{formatDateTime(application.created_at, locale)}</dd>
                </dl>
              </div>
              <ApplicationActions application={application} m={m} />
            </div>
          ))
        ) : (
          <span className="form-note">{m.apply.empty}</span>
        )}
      </section>
    </>
  );
}
