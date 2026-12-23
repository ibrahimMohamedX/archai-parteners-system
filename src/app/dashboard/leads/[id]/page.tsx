import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowRight, Trash2 } from 'lucide-react';
import { requireUser } from '@/lib/auth';
import { getMessages } from '@/lib/i18n-server';
import { leadById, projectsForLead } from '@/lib/projects';
import { formatDateTime, formatNumber } from '@/lib/format';
import { ConfirmButton } from '@/components/confirm-button';
import { deleteLeadAction } from '@/app/actions/leads';
import { createProjectFromLeadAction } from '@/app/actions/projects';
import { toEgyptMobile } from '@/lib/phone';

export const dynamic = 'force-dynamic';

export default async function LeadPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ blocked?: string }>;
}) {
  const flags = await searchParams;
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
      {flags.blocked === 'project' ? <div className="banner-error" role="alert">{m.lead.deleteBlocked}</div> : null}
      <div className="page-head">
        <div>
          <Link className="link-quiet" href="/dashboard/leads">
            <ArrowRight size={14} className="rtl-flip" />
            {m.dash.leads}
          </Link>
          <h1 style={{ marginTop: 10 }}>{lead.name}</h1>
          <p dir="ltr">
            {(() => {
              const tel = toEgyptMobile(lead.phone);
              return tel.ok ? (
                <a className="link-quiet" href={`tel:+${tel.international}`}>
                  {lead.phone}
                </a>
              ) : (
                <>
                  {lead.phone}
                  <span className="faint"> — {m.apply.phoneInvalidShort}</span>
                </>
              );
            })()}
          </p>
        </div>
        {isAdmin ? (
          <form action={deleteLeadAction}>
            <input type="hidden" name="id" value={lead.id} />
            <ConfirmButton className="btn btn-ghost btn-sm" message={m.lead.deleteConfirm} title={m.lead.delete}>
              <Trash2 size={15} />
              {m.lead.delete}
            </ConfirmButton>
          </form>
        ) : null}
      </div>

      {isAdmin ? (
        <form action={createProjectFromLeadAction} className="lead-to-project">
          <input type="hidden" name="lead_id" value={lead.id} />
          <div className="field">
            <label htmlFor="lp-value">{m.projects.value}</label>
            <input id="lp-value" name="value" className="input" inputMode="decimal" dir="ltr" placeholder="0" />
          </div>
          <div className="field">
            <label htmlFor="lp-status">{m.projects.status}</label>
            <select id="lp-status" name="status" className="input" defaultValue="open">
              <option value="open">{m.projects.statusOpen}</option>
              <option value="won">{m.projects.statusWon}</option>
              <option value="lost">{m.projects.statusLost}</option>
            </select>
          </div>
          <button className="btn btn-primary">{m.projects.fromLead}</button>
        </form>
      ) : null}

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
            <span className="muted">{m.track.label}</span>
            <span>
              <span className={`pill ${lead.track === 'embedded' ? 'pill-violet' : lead.track === 'software' ? 'pill-muted' : 'pill-muted'}`}>
                {lead.track === 'embedded' ? m.track.embedded : lead.track === 'software' ? m.track.software : m.track.none}
              </span>
            </span>
          </div>
          <div className="created-row">
            <span className="muted">{m.dash.tablePartner}</span>
            <span>
              {lead.partner_name ? (
                isAdmin && lead.partner_id ? (
                  <Link href={`/dashboard/partners/${lead.partner_id}`}>{lead.partner_name}</Link>
                ) : (
                  lead.partner_name
                )
              ) : lead.admin_name ? (
                <span>
                  {lead.admin_name} <span className="muted">· {m.adminLead.via}</span>
                </span>
              ) : (
                '—'
              )}
            </span>
          </div>
          {lead.email ? (
            <div className="created-row">
              <span className="muted">Email</span>
              <span dir="ltr">{lead.email}</span>
            </div>
          ) : null}
          <div className="created-row">
            <span className="muted">{m.dash.tableDate}</span>
            <span>{formatDateTime(lead.created_at, locale)}</span>
          </div>
          <div className="created-row">
            <span className="muted">{m.dash.tableDesc}</span>
            <span>{lead.description || m.dash.noDescription}</span>
          </div>
          {lead.idea_type ? (
            <div className="created-row">
              <span className="muted">{lead.track === 'embedded' ? m.wizard.embedded.typeQ : m.wizard.software.typeQ}</span>
              <span>{lead.idea_type}</span>
            </div>
          ) : null}
          {lead.audience ? (
            <div className="created-row">
              <span className="muted">{lead.track === 'embedded' ? m.wizard.embedded.audienceQ : m.wizard.software.audienceQ}</span>
              <span>{lead.audience}</span>
            </div>
          ) : null}
          {lead.goals ? (
            <div className="created-row">
              <span className="muted">{lead.track === 'embedded' ? m.wizard.embedded.goalsQ : m.wizard.software.goalsQ}</span>
              <span>{lead.goals}</span>
            </div>
          ) : null}
          {lead.shape ? (
            <div className="created-row">
              <span className="muted">{lead.track === 'embedded' ? m.wizard.embedded.shapeQ : m.wizard.software.shapeQ}</span>
              <span>{lead.shape}</span>
            </div>
          ) : null}
          {lead.budget ? (
            <div className="created-row">
              <span className="muted">{lead.track === 'embedded' ? m.wizard.embedded.budgetQ : m.wizard.software.budgetQ}</span>
              <span>{lead.budget}</span>
            </div>
          ) : null}
          {lead.reference_url ? (
            <div className="created-row">
              <span className="muted">{lead.track === 'embedded' ? m.wizard.embedded.referenceQ : m.wizard.software.referenceQ}</span>
              {/^https?:\/\//i.test(lead.reference_url) ? (
                <a dir="ltr" href={lead.reference_url} target="_blank" rel="noopener">
                  {lead.reference_url}
                </a>
              ) : (
                <span dir="ltr">{lead.reference_url}</span>
              )}
            </div>
          ) : null}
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
