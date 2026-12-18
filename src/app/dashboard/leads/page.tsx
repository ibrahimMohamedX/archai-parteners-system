import { requireUser } from '@/lib/auth';
import { getMessages } from '@/lib/i18n-server';
import Link from 'next/link';
import { countLeads, listLeads, listPartners } from '@/lib/queries';
import { LeadTable } from '@/components/lead-table';
import { LeadFilters } from '@/components/filters';
import { ManualLead } from '@/components/manual-lead';

export const dynamic = 'force-dynamic';

export default async function LeadsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; partner?: string; q?: string; page?: string }>;
}) {
  const user = await requireUser();
  const params = await searchParams;
  const { locale, m } = await getMessages();
  const isAdmin = user.role === 'admin';

  const partnerFilter = isAdmin && params.partner && params.partner !== 'all' ? params.partner : null;
  const partnerId = isAdmin ? partnerFilter : user.partnerId;

  const page = Math.max(1, Number(params.page || '1') || 1);
  const perPage = 25;
  const filters = { partnerId, status: params.status, search: params.q };

  const [leads, total, partners] = await Promise.all([
    listLeads({ ...filters, limit: perPage, offset: (page - 1) * perPage }),
    countLeads(filters),
    isAdmin ? listPartners() : Promise.resolve([]),
  ]);
  const pages = Math.max(1, Math.ceil(total / perPage));
  const query = (nextPage: number) => {
    const next = new URLSearchParams();
    if (params.status) next.set('status', params.status);
    if (params.partner) next.set('partner', params.partner);
    if (params.q) next.set('q', params.q);
    next.set('page', String(nextPage));
    return `/dashboard/leads?${next.toString()}`;
  };

  return (
    <>
      <div className="page-head">
        <div>
          <span className="eyebrow">{m.dash.leads}</span>
          <h1 style={{ marginTop: 8 }}>{m.dash.leads}</h1>
          <p>{isAdmin ? m.dash.overviewSub : m.dash.linkHint}</p>
        </div>
        {isAdmin ? <ManualLead m={m} partners={partners.map((p) => ({ id: p.id, name: p.name }))} /> : null}
      </div>

      {isAdmin ? (
        <LeadFilters
          statusLabels={m.status}
          partnerOptions={partners.map((partner) => ({ id: partner.id, name: partner.name }))}
          allStatuses={m.dash.filterAll}
          allPartners={m.dash.filterPartner}
          searchPlaceholder={m.dash.search}
        />
      ) : null}

      <LeadTable leads={leads} locale={locale} m={m} isAdmin={isAdmin} />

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
