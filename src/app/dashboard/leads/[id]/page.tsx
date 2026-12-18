import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowRight } from 'lucide-react';
import { requireUser } from '@/lib/auth';
import { getMessages } from '@/lib/i18n-server';
import { leadById, projectsForLead } from '@/lib/projects';
import { formatDateTime, formatNumber } from '@/lib/format';

export const dynamic = 'force-dynamic';

export default async function LeadPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await params;
  const lead = await leadById(id);
  if (!lead) notFound();
  if (user.role !== 'admin' && lead.partner_id !== user.partnerId) notFound();

  const { locale, m } = await getMessages();
  const isAdmin = user.role === 'admin';
  const projects = await projectsForLead(lead.id);
  const statusLabel = (status: string) => (m.status as Record<string, string>)[status] || status;

  return (
    <>
      <div className="page-head">
        <div>
          <Link className="link-quiet" href="/dashboard/leads">
            <ArrowRight size={14} className="rtl-flip" />
            {m.dash.leads}
          </Link>
          <h1 style={{ marginTop: 10 }}>{lead.name}</h1>
          <p dir="ltr">{lead.phone}</p>
        </div>
      </div>

      <div className="partner-detail">
        <section className="card" style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="created-row">
            <span className="muted">{m.projects.status}</span>
            <span className={`pill status-${lead.status}`}>
              <span className="pill-dot" />
              {statusLabel(lead.status)}
            </span>
          </div>
          <div className="created-row">
            <span className="muted">{m.dash.tablePartner}</span>
            <span>
              {isAdmin ? <Link href={`/dashboard/partners/${lead.partner_id}`}>{lead.partner_name}</Link> : lead.partner_name}
            </span>
          </div>
          <div className="created-row">
            <span className="muted">{m.dash.tableDate}</span>
            <span>{formatDateTime(lead.created_at, locale)}</span>
          </div>
          <div className="created-row">
            <span className="muted">{m.dash.tableDesc}</span>
            <span>{lead.description || m.dash.noDescription}</span>
          </div>
        </section>

        <section className="card" style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 12 }}>
          <h2 style={{ fontSize: 16 }}>{m.projects.title}</h2>
          {projects.length ? (
            projects.map((project) => (
              <div className="created-row" key={project.id}>
                <Link href={`/dashboard/projects/${project.id}`}>{project.title}</Link>
                <span className="mono" dir="ltr">
                  {project.value === null ? m.projects.noValue : formatNumber(project.value, locale)}
                  {' · '}
                  {project.rate_applied === null ? '—' : `${formatNumber(project.rate_applied, locale)}%`}
                </span>
              </div>
            ))
          ) : (
            <span className="form-note">{m.projects.emptyBody}</span>
          )}
        </section>
      </div>
    </>
  );
}
