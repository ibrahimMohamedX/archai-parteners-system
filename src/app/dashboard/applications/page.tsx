import Link from 'next/link';
import { requireAdmin } from '@/lib/auth';
import { getMessages } from '@/lib/i18n-server';
import { q } from '@/lib/db';
import { formatDateTime, formatNumber } from '@/lib/format';
import { toEgyptMobile } from '@/lib/phone';
import { Trash2 } from 'lucide-react';
import { ApplicationActions, type ApplicationRow } from '@/components/application-actions';
import { ConfirmButton } from '@/components/confirm-button';
import { deleteApplicationAction } from '@/app/actions/applications';

export const dynamic = 'force-dynamic';

type Filters = { q?: string; status?: string; from?: string; to?: string };

export default async function ApplicationsPage({ searchParams }: { searchParams: Promise<Filters> }) {
  await requireAdmin();
  const { locale, m } = await getMessages();
  const params = await searchParams;

  const search = (params.q || '').trim();
  const status = params.status && ['pending', 'approved', 'rejected', 'all'].includes(params.status) ? params.status : 'pending';
  const from = params.from ? `${params.from}T00:00:00` : null;
  const to = params.to ? `${params.to}T23:59:59.999` : null;

  const where: string[] = [];
  const values: unknown[] = [];
  if (status !== 'all') {
    values.push(status);
    where.push(`status = $${values.length}`);
  }
  if (search) {
    values.push(`%${search}%`);
    where.push(
      `(name ilike $${values.length} or phone ilike $${values.length} or coalesce(email,'') ilike $${values.length}
        or coalesce(faculty,'') ilike $${values.length} or coalesce(university,'') ilike $${values.length})`
    );
  }
  if (from) {
    values.push(from);
    where.push(`created_at >= $${values.length}`);
  }
  if (to) {
    values.push(to);
    where.push(`created_at <= $${values.length}`);
  }

  const [applications, counts] = await Promise.all([
    q<ApplicationRow>(
      `select id, name, phone, email, facebook, faculty, university, note, status, created_at
         from partner_applications
        ${where.length ? `where ${where.join(' and ')}` : ''}
        order by created_at desc
        limit 100`,
      values
    ),
    q<{ status: string; count: number }>(
      'select status, count(*)::int as count from partner_applications group by status'
    ),
  ]);

  const countFor = (key: string) => counts.find((row) => row.status === key)?.count ?? 0;
  const total = counts.reduce((sum, row) => sum + row.count, 0);

  const href = (next: Partial<Filters>) => {
    const merged = { q: search, status, from: params.from || '', to: params.to || '', ...next } as Filters;
    const link = new URLSearchParams();
    if (merged.q) link.set('q', merged.q);
    if (merged.status && merged.status !== 'pending') link.set('status', merged.status);
    if (merged.from) link.set('from', merged.from);
    if (merged.to) link.set('to', merged.to);
    const query = link.toString();
    return `/dashboard/applications${query ? `?${query}` : ''}`;
  };

  const statusChip = (key: string, label: string, count: number) => (
    <Link
      key={key}
      href={href({ status: key })}
      className={`chip${status === key ? ' chip-on' : ''}`}
      aria-current={status === key ? 'page' : undefined}
    >
      {label} ({formatNumber(count, locale)})
    </Link>
  );

  return (
    <>
      <div className="page-head">
        <div>
          <h1>{m.apply.titleAdmin}</h1>
          <p>{m.apply.subAdmin}</p>
        </div>
      </div>

      <div className="card app-toolbar">
        <form className="app-search" action="/dashboard/applications" method="get">
          <input
            type="search"
            name="q"
            defaultValue={search}
            className="input"
            placeholder={m.apply.searchPlaceholder}
            aria-label={m.apply.searchPlaceholder}
          />
          {status !== 'pending' ? <input type="hidden" name="status" value={status} /> : null}
          <div className="app-dates">
            <label>
              <span>{m.apply.from}</span>
              <input type="date" name="from" defaultValue={params.from || ''} className="input" />
            </label>
            <label>
              <span>{m.apply.to}</span>
              <input type="date" name="to" defaultValue={params.to || ''} className="input" />
            </label>
          </div>
          <div className="app-toolbar-actions">
            <button className="btn btn-primary btn-sm">{m.apply.searchBtn}</button>
            <Link className="btn btn-ghost btn-sm" href="/dashboard/applications">
              {m.apply.clear}
            </Link>
          </div>
        </form>

        <div className="app-chips" role="group" aria-label={m.apply.filterStatus}>
          {statusChip('pending', m.apply.statusPending, countFor('pending'))}
          {statusChip('approved', m.apply.statusApproved, countFor('approved'))}
          {statusChip('rejected', m.apply.statusRejected, countFor('rejected'))}
          {statusChip('all', m.apply.allStatuses, total)}
        </div>
      </div>

      <div className="list-count">
        {formatNumber(applications.length, locale)} {m.apply.resultsCount}
      </div>

      <section className="app-list">
        {applications.length ? (
          applications.map((application) => {
            const statusLabel =
              application.status === 'approved'
                ? m.apply.statusApproved
                : application.status === 'rejected'
                  ? m.apply.statusRejected
                  : m.apply.statusPending;
            const statusClass =
              application.status === 'approved' ? 'pill-green' : application.status === 'rejected' ? 'pill-muted' : 'pill-violet';
            return (
              <article className="card app-card" key={application.id}>
                <div className="app-card-main">
                  <div className="app-card-head">
                    <b className="app-name">{application.name}</b>
                    {(() => {
                      const tel = toEgyptMobile(application.phone);
                      return tel.ok ? (
                        <a className="app-phone" href={`tel:+${tel.international}`} dir="ltr">
                          {application.phone}
                        </a>
                      ) : (
                        <span className="app-phone app-phone-bad" dir="ltr" title={m.apply.phoneNeedsFix}>
                          {application.phone}
                        </span>
                      );
                    })()}
                    <span className={`pill ${statusClass}`}>{statusLabel}</span>
                  </div>
                  <div className="app-facts">
                    <div className="fact">
                      <span className="fact-k">{m.apply.email}</span>
                      <span className="fact-v" dir="ltr">
                        {application.email || '—'}
                      </span>
                    </div>
                    {application.facebook ? (
                      <div className="fact">
                        <span className="fact-k">{m.apply.facebook}</span>
                        <span className="fact-v" dir="ltr">
                          {/^https?:\/\//i.test(application.facebook) ? (
                            <a className="link-quiet" href={application.facebook} target="_blank" rel="noopener noreferrer">
                              {application.facebook}
                            </a>
                          ) : (
                            application.facebook
                          )}
                        </span>
                      </div>
                    ) : null}
                    <div className="fact">
                      <span className="fact-k">{m.profile.faculty}</span>
                      <span className="fact-v">{application.faculty || '—'}</span>
                    </div>
                    <div className="fact">
                      <span className="fact-k">{m.profile.university}</span>
                      <span className="fact-v">{application.university || '—'}</span>
                    </div>
                    <div className="fact">
                      <span className="fact-k">{m.apply.submittedAt}</span>
                      <span className="fact-v">{formatDateTime(application.created_at, locale)}</span>
                    </div>
                    {application.note ? (
                      <div className="fact wide">
                        <span className="fact-k">{m.apply.note}</span>
                        <span className="fact-v">{application.note}</span>
                      </div>
                    ) : null}
                  </div>
                </div>
                {application.status === 'pending' ? (
                  <div className="app-card-side">
                    <ApplicationActions application={application} m={m} />
                  </div>
                ) : (
                  <div className="app-card-side">
                    <form action={deleteApplicationAction}>
                      <input type="hidden" name="id" value={application.id} />
                      <ConfirmButton
                        className="icon-btn"
                        message={m.apply.deleteApplicationConfirm}
                        title={m.apply.deleteApplication}
                        confirmLabel={m.apply.deleteApplicationYes}
                        cancelLabel={m.apply.deleteApplicationCancel}
                      >
                        <Trash2 size={15} />
                      </ConfirmButton>
                    </form>
                  </div>
                )}
              </article>
            );
          })
        ) : (
          <div className="card" style={{ padding: 20 }}>
            <span className="form-note">{m.apply.empty}</span>
          </div>
        )}
      </section>
    </>
  );
}
