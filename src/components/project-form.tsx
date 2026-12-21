'use client';

import { Select } from '@/components/select';
import { useActionState, useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Plus, X } from 'lucide-react';
import { createProjectAction, updateProjectAction, type ProjectState } from '@/app/actions/projects';
import type { Locale, Messages } from '@/lib/i18n';
import { DateField } from '@/components/date-field';
import { isoDay } from '@/lib/format';
import type { ProjectRow } from '@/lib/projects';

type PartnerOption = { id: string; name: string };
type LeadOption = { id: string; name: string; partnerId: string | null };

export function AddProject({ m, partners, leads }: { m: Messages; partners: PartnerOption[]; leads: LeadOption[] }) {
  const [open, setOpen] = useState(false);
  const [partner, setPartner] = useState('');
  // Only that partner's leads (plus the admin's own) are offered, so the wrong
  // lead cannot be attached to the wrong partner by accident.
  const visibleLeads = partner ? leads.filter((lead) => lead.partnerId === partner || lead.partnerId === null) : leads;
  const [state, action, pending] = useActionState(createProjectAction, null as ProjectState);
  const router = useRouter();
  useEffect(() => {
    if (state?.ok) router.refresh();
  }, [state, router]);


  if (!open) {
    return (
      <button type="button" className="btn btn-primary" onClick={() => setOpen(true)}>
        <Plus size={16} />
        {m.projects.add}
      </button>
    );
  }

  return (
    <div className="modal-backdrop" onClick={() => setOpen(false)}>
      <div className="modal" onClick={(event) => event.stopPropagation()}>
        <div className="modal-head">
          <h2>{m.projects.add}</h2>
          <button type="button" className="icon-btn" onClick={() => setOpen(false)} aria-label={m.common.close}>
            <X size={16} />
          </button>
        </div>

        {state?.ok ? (
          <div className="created-box">
            <b>{m.projects.created}</b>
            <a className="btn btn-ghost btn-sm" href={state.id ? `/dashboard/projects/${state.id}` : '/dashboard/projects'}>
              {m.projects.details}
            </a>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setOpen(false)}>
              {m.common.close}
            </button>
          </div>
        ) : (
          <form action={action} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div className="field">
              <label htmlFor="pr-partner">{m.projects.partner}</label>
              <Select id="pr-partner" name="partner_id" required defaultValue="" onChange={(event) => setPartner(event.target.value)}>
                <option value="" disabled>
                  {m.projects.partner}
                </option>
                {partners.map((partner) => (
                  <option key={partner.id} value={partner.id}>
                    {partner.name}
                  </option>
                ))}
              </Select>
            </div>
            {visibleLeads.length ? (
              <div className="field">
                <label htmlFor="pr-lead">
                  {m.projects.lead} <span className="optional">{m.common.optional}</span>
                </label>
                <Select id="pr-lead" name="lead_id" defaultValue="">
                  <option value="">{m.projects.noLead}</option>
                  {visibleLeads.map((lead) => (
                    <option key={lead.id} value={lead.id}>
                      {lead.name}
                    </option>
                  ))}
                </Select>
              </div>
            ) : null}
            <div className="field">
              <label htmlFor="pr-title">{m.projects.projectTitle}</label>
              <input id="pr-title" name="title" className="input" maxLength={120} />
            </div>
            <div className="grid-2">
              <div className="field">
                <label htmlFor="pr-value">
                  {m.projects.value} <span className="optional">{m.common.optional}</span>
                </label>
                <input id="pr-value" name="value" className="input" inputMode="decimal" dir="ltr" />
              </div>
              <div className="field">
                <label htmlFor="pr-status">{m.projects.status}</label>
                <Select id="pr-status" name="status" defaultValue="open">
                  <option value="open">{m.projects.statusOpen}</option>
                  <option value="won">{m.projects.statusWon}</option>
                  <option value="lost">{m.projects.statusLost}</option>
                </Select>
              </div>
            </div>
            {state?.error ? <div className="form-error">{state.error}</div> : null}
            <div className="modal-actions">
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setOpen(false)}>
                {m.common.cancel}
              </button>
              <button className="btn btn-primary btn-sm" disabled={pending}>
                {pending ? m.projects.creating : m.projects.create}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

export function EditProject({
  m,
  project,
  locale,
  leads,
}: {
  m: Messages;
  project: ProjectRow;
  locale: Locale;
  leads: LeadOption[];
}) {
  const [state, action, pending] = useActionState(updateProjectAction, null as ProjectState);
  const closed = project.closed_at ? isoDay(project.closed_at as unknown as string) : '';

  return (
    <form action={action} className="panel" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <input type="hidden" name="id" value={project.id} />
      <h2 style={{ fontSize: 16 }}>{m.projects.details}</h2>
      <div className="field">
        <label htmlFor="ep-title">{m.projects.projectTitle}</label>
        <input id="ep-title" name="title" className="input" defaultValue={project.title} maxLength={120} />
      </div>
      <div className="grid-2">
        <div className="field">
          <label htmlFor="ep-value">{m.projects.value}</label>
          <input
            id="ep-value"
            name="value"
            className="input"
            inputMode="decimal"
            dir="ltr"
            defaultValue={project.value === null ? '' : String(project.value)}
          />
        </div>
        <div className="field">
          <label htmlFor="ep-status">{m.projects.status}</label>
          <Select id="ep-status" name="status" defaultValue={project.status}>
            <option value="open">{m.projects.statusOpen}</option>
            <option value="won">{m.projects.statusWon}</option>
            <option value="lost">{m.projects.statusLost}</option>
          </Select>
        </div>
      </div>
      <div className="field">
        <label htmlFor="ep-lead">{m.projects.lead}</label>
        <Select id="ep-lead" name="lead_id" defaultValue={project.lead_id || ''}>
          <option value="">{m.projects.noLead}</option>
          {leads.map((lead) => (
            <option key={lead.id} value={lead.id}>
              {lead.name}
            </option>
          ))}
        </Select>
      </div>
      <DateField id="ep-closed" name="closed_at" defaultValue={closed} locale={locale} label={m.projects.closedAt} />
      {state?.error ? <div className="form-error">{state.error}</div> : null}
      {state?.ok ? <div className="form-ok">{m.projects.saved}</div> : null}
      <button className="btn btn-primary btn-sm" disabled={pending} style={{ alignSelf: 'flex-start' }}>
        {pending ? m.dash.saving : m.projects.save}
      </button>
    </form>
  );
}
