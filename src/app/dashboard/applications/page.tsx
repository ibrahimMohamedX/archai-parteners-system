import { requireAdmin } from '@/lib/auth';
import { getMessages } from '@/lib/i18n-server';
import { q } from '@/lib/db';
import { formatDate } from '@/lib/format';
import { ApplicationActions, type ApplicationRow } from '@/components/application-actions';

export const dynamic = 'force-dynamic';

export default async function ApplicationsPage() {
  await requireAdmin();
  const { locale, m } = await getMessages();

  const applications = await q<ApplicationRow>(
    `select id, name, phone, email, facebook, note, created_at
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
              <div style={{ minWidth: 200, flex: 1 }}>
                <b>{application.name}</b>
                <small className="muted" style={{ display: 'block', direction: 'ltr' }}>
                  <span title={application.phone || ''} style={{ display: 'inline-block', maxWidth: 180, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', verticalAlign: 'bottom' }}>
                    {application.phone}
                  </span>
                  {application.email ? ` · ${application.email}` : ''}
                </small>
                {application.facebook ? (
                  /^https?:\/\//i.test(application.facebook) ? (
                    <a className="link-quiet" href={application.facebook} target="_blank" rel="noopener noreferrer" dir="ltr">
                      {application.facebook}
                    </a>
                  ) : (
                    <span className="link-quiet" dir="ltr">
                      {application.facebook}
                    </span>
                  )
                ) : null}
                {application.note ? <p className="form-note">{application.note}</p> : null}
                <span className="form-note">{formatDate(application.created_at, locale)}</span>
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
