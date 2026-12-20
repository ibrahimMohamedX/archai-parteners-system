'use client';

import { useActionState } from 'react';
import { KeyRound } from 'lucide-react';
import { fulfilResetRequestAction } from '@/app/actions/team';
import type { Messages } from '@/lib/i18n';
import type { PendingReset } from '@/lib/password-resets';

function Row({ request, m }: { request: PendingReset; m: Messages }) {
  const [state, action, pending] = useActionState(fulfilResetRequestAction, null);

  return (
    <div className="created-row" style={{ alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
      <span>
        <b>{request.name}</b>
        <small className="muted" style={{ display: 'block', direction: 'ltr' }}>
          {request.email}
        </small>
      </span>
      <span className={`pill ${request.delivered ? 'pill-muted' : 'pill-violet'}`}>
        {request.delivered ? m.reset.delivered : m.reset.notDelivered}
      </span>
      {state?.ok && state.password ? (
        <span className="created-box" style={{ flexBasis: '100%' }}>
          <b>{m.reset.adminDone}</b>
          <code dir="ltr">{state.password}</code>
        </span>
      ) : (
        <form action={action} style={{ marginInlineStart: 'auto' }}>
          <input type="hidden" name="user_id" value={request.user_id} />
          <button className="btn btn-ghost btn-sm" disabled={pending}>
            <KeyRound size={14} />
            {pending ? m.dash.saving : m.reset.adminMake}
          </button>
        </form>
      )}
    </div>
  );
}

export function ResetRequests({ requests, m }: { requests: PendingReset[]; m: Messages }) {
  return (
    <section className="card" style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div>
        <h2 style={{ fontSize: 16 }}>{m.reset.adminTitle}</h2>
        <p className="form-note">{m.reset.adminSub}</p>
      </div>
      {requests.length ? (
        requests.map((request) => <Row key={request.id} request={request} m={m} />)
      ) : (
        <span className="form-note">{m.reset.adminEmpty}</span>
      )}
    </section>
  );
}
