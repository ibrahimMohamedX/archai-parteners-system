import { requireUser } from '@/lib/auth';
import { getMessages } from '@/lib/i18n-server';
import Link from 'next/link';
import { countLeads, countLeadsByTrack, listLeads, listPartners } from '@/lib/queries';
import { one, q } from '@/lib/db';
import { getSettings } from '@/lib/projects';
import { LeadTable } from '@/components/lead-table';
import { LeadFilters } from '@/components/filters';
import { ManualLead } from '@/components/manual-lead';
import { formatNumber } from '@/lib/format';

export const dynamic = 'force-dynamic';

export default async function LeadsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; partner?: string; q?: string; page?: string; apage?: string; track?: string }>;
}) {
  const user = await requireUser();
  const params = await searchParams;
  const { locale, m } = await getMessages();
  const isAdmin = user.role === 'admin';

  const partnerFilter = isAdmin && params.partner && params.partner !== 'all' ? params.partner : null;
  const partnerId = isAdmin ? partnerFilter : user.partnerId;

  const page = Math.max(1, Number(params.page || '1') || 1);
  const perPage = 50;
  // The admin-origin leads have their own section, so they get their own page too.
  const adminPage = Math.max(1, Number(params.apage || '1') || 1);
  const adminPerPage = 50;
  // Admin-origin leads are shown in their own section, not in the main list.
  const track = params.track && params.track !== 'all' ? params.track : null;
  const filters = { partnerId, status: params.status, search: params.q, track, excludeAdmin: isAdmin };

  const [leads, total, partners, adminLeads, adminLeadsTotal, settings, trackCounts] = await Promise.all([
    listLeads({ ...filters, limit: perPage, offset: (page - 1) * perPage }),
    countLeads(filters),
    isAdmin ? listPartners() : Promise.resolve([]),
    isAdmin
      ? q<import('@/lib/types').Lead>(
          `select l.id, l.partner_id, l.admin_id, a.name as admin_name, l.name, l.phone, l.email,
                  l.description, l.status, l.created_at, l.track
             from leads l join users a on a.id = l.admin_id
            where 1 = 1
             ${partnerFilter ? 'and l.partner_id = $1' : ''}
             ${params.status && params.status !== 'all' ? `and l.status = '${['new', 'contacted', 'qualified', 'won', 'lost'].includes(String(params.status)) ? params.status : 'new'}'` : ''}
             ${params.q ? `and (l.name ilike '%${String(params.q).replace(/'/g, "''")}%' or l.phone ilike '%${String(params.q).replace(/'/g, "''")}%' or l.description ilike '%${String(params.q).replace(/'/g, "''")}%')` : ''}
             ${track ? (track === 'none' ? "and (l.track is null or l.track = '')" : `and l.track = '${track === 'embedded' ? 'embedded' : 'software'}'`) : ''}
            order by l.created_at desc
            limit ${adminPerPage} offset ${(adminPage - 1) * adminPerPage}`,
          partnerFilter ? [partnerFilter] : []
        )
      : Promise.resolve([]),
    isAdmin
      ? one<{ count: number }>(
          `select count(*)::int as count from leads l where l.admin_id is not null
           ${partnerFilter ? 'and l.partner_id = $1' : ''}
           ${params.status && params.status !== 'all' ? `and l.status = '${['new', 'contacted', 'qualified', 'won', 'lost'].includes(String(params.status)) ? params.status : 'new'}'` : ''}
           ${params.q ? `and (l.name ilike '%${String(params.q).replace(/'/g, "''")}%' or l.phone ilike '%${String(params.q).replace(/'/g, "''")}%')` : ''}`,
          partnerFilter ? [partnerFilter] : []
        ).then((row) => row?.count ?? 0)
      : Promise.resolve(0),
    getSettings(),
    // Admin leads sit in their own section on this page, so the counts cover both.
    countLeadsByTrack({ partnerId, excludeAdmin: false }),
  ]);
  const vipLabel = settings.vip_label[locale] || m.adminLead.vip;
  const pages = Math.max(1, Math.ceil(total / perPage));
  const adminPages = Math.max(1, Math.ceil(adminLeadsTotal / adminPerPage));
  const adminQuery = (nextPage: number) => {
    const next = new URLSearchParams();
    if (params.status) next.set('status', params.status);
    if (params.partner) next.set('partner', params.partner);
    if (params.q) next.set('q', params.q);
    if (params.track) next.set('track', params.track);
    if (nextPage > 1) next.set('apage', String(nextPage));
    const query = next.toString();
    return `/dashboard/leads${query ? `?${query}` : ''}`;
  };
  const query = (nextPage: number) => {
    const next = new URLSearchParams();
    if (params.status) next.set('status', params.status);
    if (params.partner) next.set('partner', params.partner);
    if (params.q) next.set('q', params.q);
    if (params.track) next.set('track', params.track);
    next.set('page', String(nextPage));
    return `/dashboard/leads?${next.toString()}`;
  };

  return (
    <>
      <div className="page-head">
        <div>
          <h1>{m.dash.leads}</h1>
          <p>{isAdmin ? m.dash.overviewSub : m.dash.linkHint}</p>
        </div>
        {isAdmin ? <ManualLead m={m} partners={partners.map((p) => ({ id: p.id, name: p.name }))} /> : null}
      </div>

      <LeadFilters
        statusLabels={m.status}
        partnerOptions={partners.map((partner) => ({ id: partner.id, name: partner.name }))}
        allStatuses={m.dash.filterAll}
        allPartners={m.dash.filterPartner}
        searchPlaceholder={m.dash.search}
        trackLabels={m.track}
        trackCounts={trackCounts}
        showPartnerFilter={isAdmin}
      />

      {isAdmin ? (
        <section style={{ marginBottom: 22 }}>
          <h2 style={{ fontSize: 15, margin: '0 0 4px' }}>{m.adminLead.title}</h2>
          <p style={{ color: 'var(--muted)', margin: '0 0 10px', fontSize: 13 }}>
            {m.adminLead.sub} · {formatNumber(adminLeadsTotal, locale)} {m.dash.leads}
          </p>
          {adminLeads.length ? (
            <>
              <LeadTable leads={adminLeads} locale={locale} m={m} isAdmin={isAdmin} vipLabel={vipLabel} />
              {adminPages > 1 ? (
                <div className="pager">
                  {adminPage > 1 ? (
                    <Link className="btn btn-ghost btn-sm" href={adminQuery(adminPage - 1)}>
                      {m.common.prev}
                    </Link>
                  ) : null}
                  <span className="pager-info">
                    {formatNumber(adminPage, locale)} / {formatNumber(adminPages, locale)}
                  </span>
                  {adminPage < adminPages ? (
                    <Link className="btn btn-ghost btn-sm" href={adminQuery(adminPage + 1)}>
                      {m.common.next}
                    </Link>
                  ) : null}
                </div>
              ) : null}
            </>
          ) : (
            <div className="table-card">
              <div className="empty">
                <b>{m.adminLead.empty}</b>
              </div>
            </div>
          )}
        </section>
      ) : null}

      <div className="list-count">
        {formatNumber(total, locale)} {m.dash.leads}
        {total > perPage ? ` · ${formatNumber(page, locale)}/${formatNumber(pages, locale)}` : ''}
      </div>
      <LeadTable leads={leads} locale={locale} m={m} isAdmin={isAdmin} vipLabel={vipLabel} />

      <div className="pager">
        {page > 1 ? (
          <Link className="btn btn-ghost btn-sm" href={query(page - 1)}>
            {m.common.prev}
          </Link>
        ) : null}
        <span className="pager-info">
          {m.common.page} {page} / {pages} — {total} {m.dash.leads}
        </span>
        {page < pages ? (
          <Link className="btn btn-ghost btn-sm" href={query(page + 1)}>
            {m.common.next}
          </Link>
        ) : null}
      </div>
    </>
  );
}
