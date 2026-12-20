'use client';

import { useActionState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { setPartnerOverrideAction, type ProjectState } from '@/app/actions/projects';
import type { Messages } from '@/lib/i18n';

export function OverrideForm({
  m,
  partnerId,
  override,
}: {
  m: Messages;
  partnerId: string;
  override: number | null;
}) {
  const [state, action, pending] = useActionState(setPartnerOverrideAction, null as ProjectState);
  const router = useRouter();
  useEffect(() => {
    if (state?.ok) router.refresh();
  }, [state, router]);


  return (
    <form action={action} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <input type="hidden" name="partner_id" value={partnerId} />
      <div className="field">
        <label htmlFor="ov-rate">{m.projects.override}</label>
        <input
          id="ov-rate"
          name="rate_override"
          className="input"
          inputMode="decimal"
          dir="ltr"
          placeholder="%"
          defaultValue={override === null ? '' : String(override)}
        />
        <span className="form-note">{m.projects.overrideHint}</span>
      </div>
      {state?.error ? <div className="form-error">{state.error}</div> : null}
      {state?.ok ? <div className="form-ok">{m.projects.overrideSaved}</div> : null}
      <button className="btn btn-ghost btn-sm" disabled={pending} style={{ alignSelf: 'flex-start' }}>
        {pending ? m.dash.saving : m.projects.save}
      </button>
    </form>
  );
}
