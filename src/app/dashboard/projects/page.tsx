import { Select } from '@/components/select';
import Link from 'next/link';
import { Search } from 'lucide-react';
import { requireUser } from '@/lib/auth';
import { getMessages } from '@/lib/i18n-server';
import { DateField } from '@/components/date-field';
import { listPartners } from '@/lib/queries';
import { q } from '@/lib/db';
import { countProjects, listProjects, partnerMetrics } from '@/lib/projects';
import { AddProject } from '@/components/project-form';
import { formatDate, formatNumber } from '@/lib/format';

export const dynamic = 'force-dynamic';

type OpenLead = { id: string; name: string; partner_id: string | null };

export default async function ProjectsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string; partner?: string; from?: string; to?: string; page?: string }>;
}) {
  const user = await requireUser();
  const params = await searchParams;
  const { locale, m } = await getMessages();
  const isAdmin = user.role === 'admin';

  const partnerFilter = isAdmin && params.partner && params.partner !== 'all' ? params.partner : null;
  const partnerId = isAdmin ? partnerFilter : user.partnerId;
  const from = params.from ? `${params.from}T00:00:00` : null;
  const to = params.to ? `${params.to}T23:59:59.999` : null;
  const page = Math.max(1, Number(params.page || '1') || 1);
  const perPage = 25;

  const [rows, total, metrics, partners, openLeads] = await Promise.all([
    listProjects({ partnerId, status: params.status, search: params.q, from, to, limit: perPage, offset: (page - 1) * perPage }),
    countProjects({ partnerId, status: params.status, search: params.q, from, to }),
    partnerMetrics(partnerId, from, to),
    isAdmin ? listPartners() : Promise.resolve([]),
    // A project is made from a lead; the picker offers the leads that have none yet.
    isAdmin
      ? q<OpenLead>(
          `select l.id, l.name, l.partner_id
             from leads l
            where not exists (select 1 from projects p where p.lead_id = l.id)
            order by l.created_at desc
            limit 200`
        )
      : Promise.resolve([]),
  ]);

  const pages = Math.max(1, Math.ceil(total / perPage));
  const pageHref = (nextPage: number) => {
    const next = new URLSearchParams();
    if (params.q) next.set('q', params.q);
    if (params.status && params.status !== 'all') next.set('status', params.status);
    if (params.partner && params.partner !== 'all') next.set('partner', params.partner);
    if (params.from) next.set('from', params.from);
    if (params.to) next.set('to', params.to);
    if (nextPage > 1) next.set('page', String(nextPage));
    const query = next.toString();
    return `/dashboard/projects${query ? `?${query}` : ''}`;
  };

  const statusLabel = (status: string) =>
    status === 'won' ? m.projects.statusWon : status === 'lost' ? m.projects.statusLost : m.projects.statusOpen;

  return (
    <>
      <div className="page-head">
        <div>
          <h1>{m.projects.title}</h1>
          <p>{m.projects.subtitle}</p>
        </div>
        {isAdmin ? (
          <AddProject
            m={m}
            partners={partners.map((p) => ({ id: p.id, name: p.name }))}
            leads={openLeads.map((lead) => ({ id: lead.id, name: lead.name, partnerId: lead.partner_id }))}
          />
        ) : null}
      </div>

      <div className="stat-grid">
        <div className="stat">
          <div className="stat-top">
            <span>{m.metrics.projects}</span>
          </div>
          <strong>{formatNumber(total, locale)}</strong>
        </div>
        <div className="stat">
          <div className="stat-top">
            <span>{m.projects.totalValue}</span>
          </div>
          <strong>{formatNumber(metrics.value, locale)}</strong>
          <small>{m.projects.currency}</small>
        </div>
        <div className="stat">
          <div className="stat-top">
            <span>{m.projects.totalCommission}</span>
          </div>
          <strong>{formatNumber(metrics.commission, locale)}</strong>
          <small>{m.projects.currency}</small>
        </div>
        <div className="stat">
          <div className="stat-top">
            <span>{m.metrics.openProjects}</span>
          </div>
          <strong>{formatNumber(metrics.projectsOpen, locale)}</strong>
        </div>
      </div>

      <form className="toolbar" method="get" action="/dashboard/projects">
        <div className="search">
          <Search size={16} />
          <input name="q" defaultValue={params.q || ''} placeholder={m.projects.searchPlaceholder} aria-label={m.projects.searchPlaceholder} />
        </div>
        <Select name="status" defaultValue={params.status || 'all'} aria-label={m.projects.status}>
          <option value="all">{m.projects.allStatuses}</option>
          <option value="open">{m.projects.statusOpen}</option>
          <option value="won">{m.projects.statusWon}</option>
          <option value="lost">{m.projects.statusLost}</option>
        </Select>
        {isAdmin ? (
          <Select name="partner" defaultValue={params.partner || 'all'} aria-label={m.projects.partner}>
            <option value="all">{m.dash.filterPartner}</option>
            {partners.map((partner) => (
              <option key={partner.id} value={partner.id}>
                {partner.name}
              </option>
            ))}
          </Select>
        ) : null}
        <DateField id="pr-from" name="from" defaultValue={params.from || ''} locale={locale} label={m.metrics.from} width={120} />
        <DateField id="pr-to" name="to" defaultValue={params.to || ''} locale={locale} label={m.metrics.to} width={120} />
        <button className="btn btn-ghost btn-sm" type="submit">
          {m.metrics.apply}
        </button>
      </form>

      {rows.length ? (
        <div className="table-card">
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>{m.projects.projectTitle}</th>
                  {isAdmin ? <th>{m.projects.partner}</th> : null}
                  <th>{m.projects.value}</th>
                  <th>{m.projects.rate}</th>
                  <th>{m.projects.commission}</th>
                  <th>{m.projects.status}</th>
                  <th>{m.projects.closedAt}</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {rows.map((project) => (
                  <tr key={project.id}>
                    <td data-label={m.projects.projectTitle}>
                      <div className="cell-person">
                        <span>
                          <b>{project.title}</b>
                          <small>{project.lead_name || m.projects.noLead}</small>
                        </span>
                      </div>
                    </td>
                    {isAdmin ? (
                      <td data-label={m.projects.partner}>
                        <Link href={`/dashboard/partners/${project.partner_id}`}>{project.partner_name}</Link>
                      </td>
                    ) : null}
                    <td data-label={m.projects.value}>
                      <span className="mono" dir="ltr">
                        {project.value === null ? m.projects.noValue : formatNumber(project.value, locale)}
                      </span>
                    </td>
                    <td data-label={m.projects.rate}>
                      <span className="mono" dir="ltr">
                        {project.rate_applied === null ? '—' : `${formatNumber(project.rate_applied, locale)}%`}
                      </span>
                    </td>
                    <td data-label={m.projects.commission}>
                      <span className="mono" dir="ltr">
                        {project.commission_amount === null ? '—' : formatNumber(project.commission_amount, locale)}
                      </span>
                    </td>
                    <td data-label={m.projects.status}>
                      <span className={`pill ${project.status === 'won' ? 'pill-green' : project.status === 'lost' ? 'pill-muted' : 'pill-violet'}`}>
                        <span className="pill-dot" />
                        {statusLabel(project.status)}
                      </span>
                    </td>
                    <td data-label={m.projects.closedAt}>
                      <span className="muted" style={{ fontSize: 13 }}>
                        {formatDate(project.closed_at || project.created_at, locale)}
                      </span>
                    </td>
                    <td>
                      <div className="cell-actions">
                        <Link className="btn btn-ghost btn-sm" href={`/dashboard/projects/${project.id}`}>
                          {m.projects.details}
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="table-card">
          <div className="empty">
            <b>{m.projects.empty}</b>
            <span>{m.projects.emptyBody}</span>
          </div>
        </div>
      )}

      {pages > 1 ? (
        <div className="pager">
          {page > 1 ? (
            <Link className="btn btn-ghost btn-sm" href={pageHref(page - 1)}>
              {m.common.prev}
            </Link>
          ) : null}
          <span className="pager-info">
            {page} / {pages} — {total}
          </span>
          {page < pages ? (
            <Link className="btn btn-ghost btn-sm" href={pageHref(page + 1)}>
              {m.common.next}
            </Link>
          ) : null}
        </div>
      ) : null}
    </>
  );
}
