'use client';

import { Select } from '@/components/select';
import { useActionState, useState, useEffect } from 'react';
import { Modal } from './modal';
import { useRouter } from 'next/navigation';
import { Plus, X } from 'lucide-react';
import { createManualLeadAction, type ManualLeadState } from '@/app/actions/leads';
import type { Messages } from '@/lib/i18n';

export function ManualLead({ m, partners }: { m: Messages; partners: { id: string; name: string }[] }) {
  const [open, setOpen] = useState(false);
  const [state, action, pending] = useActionState(createManualLeadAction, null as ManualLeadState);
  const [localError, setLocalError] = useState<string | null>(null);
  const router = useRouter();

  // A refresh in the middle of typing must not lose what was typed.
  const DRAFT = 'archai-admin-lead-draft';
  type Draft = { name?: string; phone?: string; description?: string; partner?: string; track?: string };
  const [draft, setDraft] = useState<Draft>({});
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(DRAFT);
      if (raw) setDraft(JSON.parse(raw) as Draft);
    } catch {
      /* ignore a broken draft */
    }
  }, []);
  const keep = (field: keyof Draft, value: string) => {
    setDraft((prev) => {
      const next = { ...prev, [field]: value };
      try {
        window.localStorage.setItem(DRAFT, JSON.stringify(next));
      } catch {
        /* storage may be full or blocked */
      }
      return next;
    });
  };
  useEffect(() => {
    if (state?.ok) {
      try {
        window.localStorage.removeItem('archai-admin-lead-draft');
      } catch {
        /* nothing to clear */
      }
      setDraft({});
      router.refresh();
    }
  }, [state, router]);


  if (!open) {
    return (
      <button type="button" className="btn btn-ghost" onClick={() => setOpen(true)}>
        <Plus size={16} />
        {m.dash.addLead}
      </button>
    );
  }

  return (
    <Modal onClose={() => setOpen(false)} ariaLabel={m.dash.addLead} className="panel modal-panel">
      <div className="panel-head">
        <div>
          <h2>{m.dash.addLead}</h2>
          <p className="form-note" style={{ marginTop: 4 }}>{m.dash.addLeadHint}</p>
        </div>
        <button type="button" className="icon-btn" onClick={() => setOpen(false)} aria-label={m.common.close}>
          <X size={16} />
        </button>
      </div>
      <form
        action={action}
        noValidate
        style={{ display: 'flex', flexDirection: 'column', gap: 14 }}
        onSubmit={(event) => {
          const data = new FormData(event.currentTarget);
          const name = String(data.get('name') || '').trim();
          const phone = String(data.get('phone') || '').trim();
          if (name.length < 2 || phone.replace(/\D/g, '').length < 8) {
            event.preventDefault();
            setLocalError(m.common.errRequired);
            return;
          }
          if (!String(data.get('partner_id') || '')) {
            event.preventDefault();
            setLocalError(m.dash.addLeadPickPartnerError);
            return;
          }
          setLocalError(null);
        }}
      >
        <div className="grid-2">
          <div className="field">
            <label htmlFor="ml-name">{m.dash.leadName}</label>
            <input id="ml-name" name="name" className="input" required minLength={2} defaultValue={draft.name || ''} onChange={(e) => keep('name', e.target.value)} />
          </div>
          <div className="field">
            <label htmlFor="ml-phone">{m.dash.leadPhone}</label>
            <input id="ml-phone" name="phone" className="input" required inputMode="tel" dir="ltr" defaultValue={draft.phone || ''} onChange={(e) => keep('phone', e.target.value)} />
          </div>
          <div className="field">
            <label htmlFor="ml-partner">{m.dash.addLeadPartner}</label>
            <Select id="ml-partner" name="partner_id" required defaultValue={draft.partner || ''} onChange={(e) => keep('partner', e.target.value)}>
              <option value="" disabled>
                {m.dash.addLeadPickPartner}
              </option>
              <option value="admin">{m.dash.addLeadNoPartner}</option>
              {partners.map((partner) => (
                <option key={partner.id} value={partner.id}>
                  {partner.name}
                </option>
              ))}
            </Select>
          </div>
          <div className="field">
            <label htmlFor="ml-track">{m.track.label}</label>
            <Select id="ml-track" name="track" defaultValue={draft.track || ''} onChange={(e) => keep('track', e.target.value)}>
              <option value="">{m.track.none}</option>
              <option value="embedded">{m.track.embedded}</option>
              <option value="software">{m.track.software}</option>
            </Select>
          </div>
          <div className="field">
            <label htmlFor="ml-desc">
              {m.lead.description} <span className="optional">{m.common.optional}</span>
            </label>
            <input id="ml-desc" name="description" className="input" maxLength={600} defaultValue={draft.description || ''} onChange={(e) => keep('description', e.target.value)} />
          </div>
        </div>
        {localError ? <div className="form-error">{localError}</div> : null}
        {state?.error ? <div className="form-error">{state.error}</div> : null}
        {state?.ok ? <div className="created-box">{m.dash.addLeadDone}</div> : null}
        <button className="btn btn-primary" disabled={pending} style={{ alignSelf: 'flex-start' }}>
          <Plus size={16} />
          {pending ? m.dash.creating : m.dash.addLeadSubmit}
        </button>
      </form>
    </Modal>
  );
}
