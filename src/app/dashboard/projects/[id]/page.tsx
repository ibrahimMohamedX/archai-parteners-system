import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowRight, Trash2 } from 'lucide-react';
import { requireUser } from '@/lib/auth';
import { getMessages } from '@/lib/i18n-server';
import { getProject } from '@/lib/projects';
import { deleteProjectAction } from '@/app/actions/projects';
import { EditProject } from '@/components/project-form';
import { q } from '@/lib/db';
import { ConfirmButton } from '@/components/confirm-button';
import { formatDate, formatNumber } from '@/lib/format';

export const dynamic = 'force-dynamic';

export default async function ProjectPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await params;
  const project = await getProject(id);
  if (!project) notFound();
  if (user.role !== 'admin' && project.partner_id !== user.partnerId) notFound();

  const { locale, m } = await getMessages();
  // Leads that have no project yet, plus this project's own lead.
  const leadRows = user.role === 'admin'
    ? await q<{ id: string; name: string; partner_id: string | null }>(
        `select l.id, l.name, l.partner_id
           from leads l
          where l.id = $1
             or not exists (select 1 from projects p where p.lead_id = l.id)
          order by l.created_at desc
          limit 200`,
        [project.lead_id]
      )
    : [];
  const leadOptions = leadRows.map((lead) => ({ id: lead.id, name: lead.name, partnerId: lead.partner_id }));
  const isAdmin = user.role === 'admin';
  const statusLabel =
    project.status === 'won' ? m.projects.statusWon : project.status === 'lost' ? m.projects.statusLost : m.projects.statusOpen;

  return (
    <>
      <div className="page-head">
        <div>
          <Link className="link-quiet" href="/dashboard/projects">
            <ArrowRight size={14} className="rtl-flip" />
            {m.projects.backToProjects}
          </Link>
          <h1 style={{ marginTop: 10 }}>{project.title}</h1>
          <p>
            {isAdmin ? (
              <Link href={`/dashboard/partners/${project.partner_id}`}>{project.partner_name}</Link>
            ) : (
              project.partner_name
            )}
            {project.lead_id && project.lead_name ? (
              <>
                {' · '}
                {isAdmin ? <Link href={`/dashboard/leads/${project.lead_id}`}>{project.lead_name}</Link> : project.lead_name}
              </>
            ) : null}
          </p>
        </div>
        {isAdmin ? (
          <form action={deleteProjectAction}>
            <input type="hidden" name="id" value={project.id} />
            <ConfirmButton className="btn btn-ghost btn-sm" message={m.projects.deleteConfirm} title={m.projects.delete}>
              <Trash2 size={14} />
              {m.projects.delete}
            </ConfirmButton>
          </form>
        ) : null}
      </div>

      <div className="partner-detail">
        <section className="card" style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="created-row">
            <span className="muted">{m.projects.status}</span>
            <span className={`pill ${project.status === 'won' ? 'pill-green' : project.status === 'lost' ? 'pill-muted' : 'pill-violet'}`}>
              <span className="pill-dot" />
              {statusLabel}
            </span>
          </div>
          <div className="created-row">
            <span className="muted">{m.projects.value}</span>
            <span className="mono" dir="ltr">
              {project.value === null ? m.projects.noValue : `${formatNumber(project.value, locale)} ${m.projects.currency}`}
            </span>
          </div>
          <div className="created-row">
            <span className="muted">{m.projects.rate}</span>
            <span className="mono" dir="ltr">
              {project.rate_applied === null ? '—' : `${formatNumber(project.rate_applied, locale)}%`}
            </span>
          </div>
          <div className="created-row">
            <span className="muted">{m.projects.commission}</span>
            <span className="mono" dir="ltr">
              {project.commission_amount === null
                ? '—'
                : `${formatNumber(project.commission_amount, locale)} ${m.projects.currency}`}
            </span>
          </div>
          <div className="created-row">
            <span className="muted">{m.projects.closedAt}</span>
            <span>{formatDate(project.closed_at || project.created_at, locale)}</span>
          </div>
        </section>

        {isAdmin ? <EditProject m={m} project={project} locale={locale} leads={leadOptions} /> : null}
      </div>
    </>
  );
}
