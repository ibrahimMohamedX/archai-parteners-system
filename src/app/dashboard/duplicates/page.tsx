import Link from 'next/link';
import { requireAdmin } from '@/lib/auth';
import { getMessages } from '@/lib/i18n-server';
import { q } from '@/lib/db';
import { emailKey, facebookKey, phoneKey } from '@/lib/dedupe';
import { formatDate } from '@/lib/format';

export const dynamic = 'force-dynamic';

type Row = {
  id: string;
  kind: 'partner' | 'application' | 'lead';
  name: string;
  phone: string | null;
  email: string | null;
  facebook: string | null;
  created_at: string;
  active: boolean | null;
  status: string | null;
  track: string | null;
};

type Group = { key: string; rows: Row[] };

function groupBy(rows: Row[], pick: (row: Row) => string): Group[] {
  const buckets = new Map<string, Row[]>();
  for (const row of rows) {
    const key = pick(row);
    if (!key) continue;
    const bucket = buckets.get(key);
    if (bucket) bucket.push(row);
    else buckets.set(key, [row]);
  }
  return [...buckets.entries()]
    .filter(([, bucket]) => bucket.length > 1)
    .map(([key, bucket]) => ({ key, rows: bucket }))
    .sort((a, b) => b.rows.length - a.rows.length);
}

export default async function DuplicatesPage() {
  await requireAdmin();
  const { locale, m } = await getMessages();

  // Leads carry a phone only, so they join the phone groups and can sit next to a
  // partner or an application that shares the number; they never form an email or
  // Facebook group on their own.
  const rows = await q<Row>(
    `select id, 'partner'::text as kind, name, phone, email, facebook, created_at, active, null::text as status,
            null::text as track
       from partners
     union all
     select id, 'application'::text as kind, name, phone, email, facebook, created_at, null::boolean as active, status,
            null::text as track
       from partner_applications
     union all
     select id, 'lead'::text as kind, name, phone, null::text as email, null::text as facebook, created_at,
            null::boolean as active, status, track
       from leads`
  );

  const byPhone = groupBy(rows, (row) => phoneKey(row.phone));
  const byEmail = groupBy(rows, (row) => emailKey(row.email));
  const byFacebook = groupBy(rows, (row) => facebookKey(row.facebook));
  const total = byPhone.length + byEmail.length + byFacebook.length;

  const sections = [
    { title: m.dupes.phone, groups: byPhone, keyLabel: (g: Group) => g.key },
    { title: m.dupes.email, groups: byEmail, keyLabel: (g: Group) => g.key },
    { title: m.dupes.facebook, groups: byFacebook, keyLabel: (g: Group) => g.key },
  ];

  const kindLabel = (row: Row) =>
    row.kind === 'partner' ? m.dupes.partner : row.kind === 'application' ? m.dupes.application : m.dupes.lead;
  const statusLabel = (status: string) =>
    status === 'pending'
      ? m.dupes.pending
      : status === 'approved'
        ? m.apply.approved
        : status === 'rejected'
          ? m.apply.rejected
          : status in m.status
            ? m.status[status as keyof typeof m.status]
            : status;
  const href = (row: Row) =>
    row.kind === 'partner'
      ? `/dashboard/partners/${row.id}`
      : row.kind === 'lead'
        ? `/dashboard/leads/${row.id}`
        : '/dashboard/applications';

  return (
    <>
      <div className="page-head">
        <div>
          <span className="eyebrow">{m.dupes.title}</span>
          <h1 style={{ marginTop: 8 }}>{m.dupes.title}</h1>
          <p>{m.dupes.sub}</p>
        </div>
      </div>

      <div className="card" style={{ padding: 16, marginBottom: 18 }}>
        <b>{m.dupes.readOnly}</b>
        <p style={{ margin: '6px 0 0', color: 'var(--muted)' }}>{m.dupes.readOnlyHint}</p>
      </div>

      {total === 0 ? (
        <div className="card" style={{ padding: 28, textAlign: 'center', color: 'var(--muted)' }}>
          {m.dupes.none}
        </div>
      ) : (
        sections.map((section) =>
          section.groups.length ? (
            <section key={section.title} style={{ marginBottom: 26 }}>
              <h2 style={{ fontSize: 15, margin: '0 0 10px' }}>{section.title}</h2>
              {section.groups.map((group) => (
                <div className="card" key={`${section.title}-${group.key}`} style={{ padding: 0, marginBottom: 12, overflow: 'hidden' }}>
                  <div style={{ padding: '10px 14px', borderBottom: '1px solid var(--border)' }}>
                    <b dir="ltr">{section.keyLabel(group)}</b>
                    <span style={{ color: 'var(--muted)', marginInlineStart: 10 }}>
                      · {group.rows.length} {m.dupes.records}
                    </span>
                  </div>
                  <table className="table">
                    <tbody>
                      {group.rows.map((row) => (
                        <tr key={`${row.kind}-${row.id}`}>
                          <td style={{ width: 110 }}>
                            <span className={`pill ${row.kind === 'partner' ? 'pill-violet' : row.kind === 'lead' ? 'pill-green' : 'pill-muted'}`}>
                            {kindLabel(row)}
                          </span>
                          </td>
                          <td>
                            <Link href={href(row)}>{row.name}</Link>
                            {row.kind === 'partner' && row.active === false ? (
                              <span className="pill pill-muted" style={{ marginInlineStart: 6 }}>
                                {m.dupes.paused}
                              </span>
                            ) : null}
                            {(row.kind === 'application' || row.kind === 'lead') && row.status ? (
                              <span className="pill pill-muted" style={{ marginInlineStart: 6 }}>
                                {statusLabel(row.status)}
                              </span>
                            ) : null}
                          </td>
                          <td dir="ltr">
                            {row.phone || '—'}
                            {row.kind === 'lead' ? (
                              <span className="pill pill-muted" style={{ marginInlineStart: 8, height: 20, fontSize: 10 }}>
                                {row.track === 'embedded' ? m.track.embeddedShort : row.track === 'software' ? m.track.softwareShort : m.track.none}
                              </span>
                            ) : null}
                          </td>
                          <td dir="ltr">{row.email || '—'}</td>
                          <td dir="ltr" style={{ maxWidth: 220, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {row.facebook || '—'}
                          </td>
                          <td style={{ color: 'var(--muted)', whiteSpace: 'nowrap' }}>{formatDate(row.created_at, locale)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ))}
            </section>
          ) : null
        )
      )}
    </>
  );
}
