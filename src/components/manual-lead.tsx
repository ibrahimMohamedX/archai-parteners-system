'use client';

import { Select } from '@/components/select';
import { useActionState, useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Plus, X } from 'lucide-react';
import { createManualLeadAction, type ManualLeadState } from '@/app/actions/leads';
import type { Messages } from '@/lib/i18n';

export function ManualLead({ m, partners }: { m: Messages; partners: { id: string; name: string }[] }) {
  const [open, setOpen] = useState(false);
  const [state, action, pending] = useActionState(createManualLeadAction, null as ManualLeadState);
  const [localError, setLocalError] = useState<string | null>(null);
  const router = useRouter();
  useEffect(() => {
    if (state?.ok) router.refresh();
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
    <div className="panel" role="dialog" aria-modal="true" aria-label={m.dash.addLead} style={{ width: '100%' }}>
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
            <input id="ml-name" name="name" className="input" required minLength={2} />
          </div>
          <div className="field">
            <label htmlFor="ml-phone">{m.dash.leadPhone}</label>
            <input id="ml-phone" name="phone" className="input" required inputMode="tel" dir="ltr" />
          </div>
          <div className="field">
            <label htmlFor="ml-partner">{m.dash.addLeadPartner}</label>
            <Select id="ml-partner" name="partner_id" required defaultValue="">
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
            <Select id="ml-track" name="track" defaultValue="">
              <option value="">{m.track.none}</option>
              <option value="embedded">{m.track.embedded}</option>
              <option value="software">{m.track.software}</option>
            </Select>
          </div>
          <div className="field">
            <label htmlFor="ml-desc">
              {m.lead.description} <span className="optional">{m.common.optional}</span>
            </label>
            <input id="ml-desc" name="description" className="input" maxLength={600} />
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
    </div>
  );
}
