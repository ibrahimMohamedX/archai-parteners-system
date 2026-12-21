'use client';

import { useActionState } from 'react';
import {
  cancelEmailChangeAction,
  confirmEmailChangeAction,
  requestEmailChangeAction,
  updateFacebookAction,
  type ContactState,
} from '@/app/actions/partner-contact';
import { togglePartnerPasswordChangeAction } from '@/app/actions/partners';
import type { Messages } from '@/lib/i18n';

export function PartnerContactCard({
  m,
  partnerId,
  email,
  facebook,
  faculty,
  university,
  passwordAllowed,
  pendingEmail,
}: {
  m: Messages;
  partnerId: string;
  email: string | null;
  facebook: string | null;
  faculty: string | null;
  university: string | null;
  passwordAllowed: boolean;
  pendingEmail: string | null;
}) {
  const [requestState, requestAction, requestPending] = useActionState(requestEmailChangeAction, null as ContactState);
  const [confirmState, confirmAction, confirmPending] = useActionState(confirmEmailChangeAction, null as ContactState);
  const [cancelState, cancelAction, cancelPending] = useActionState(cancelEmailChangeAction, null as ContactState);
  const [facebookState, facebookAction, facebookPending] = useActionState(updateFacebookAction, null as ContactState);

  const waitingFor = pendingEmail || requestState?.sentTo || null;

  return (
    <section className="card" style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div>
        <h2 style={{ fontSize: 17 }}>{m.partnerContact.title}</h2>
        <p className="form-note" style={{ marginTop: 6 }}>
          {m.partnerContact.partnerLockedNote}
        </p>
      </div>

      <div className="created-row">
        <span className="muted">{m.partnerContact.email}</span>
        <span dir="ltr">{email || m.partnerContact.none}</span>
      </div>

      {waitingFor ? (
        <div className="panel" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <span className="form-note">{m.partnerContact.pendingNote.replace('{email}', waitingFor)}</span>
          {requestState?.ok ? (
            <div className="form-ok">{m.partnerContact.codeSent.replace('{email}', requestState.sentTo || waitingFor)}</div>
          ) : null}
          <form action={confirmAction} style={{ display: 'flex', gap: 10, alignItems: 'flex-end', flexWrap: 'wrap' }}>
            <input type="hidden" name="partnerId" value={partnerId} />
            <div className="field" style={{ gap: 4 }}>
              <label htmlFor="pc-code">{m.partnerContact.code}</label>
              <input id="pc-code" name="code" className="input" inputMode="numeric" dir="ltr" maxLength={6} required style={{ width: 140 }} />
            </div>
            <button className="btn btn-primary btn-sm" disabled={confirmPending}>
              {confirmPending ? m.dash.saving : m.partnerContact.confirm}
            </button>
          </form>
          {confirmState?.ok ? <div className="form-ok">{m.partnerContact.emailChanged}</div> : null}
          {confirmState?.error ? <div className="form-error">{confirmState.error}</div> : null}
          <form action={cancelAction}>
            <input type="hidden" name="partnerId" value={partnerId} />
            <button className="btn btn-ghost btn-sm" disabled={cancelPending}>
              {m.partnerContact.cancel}
            </button>
          </form>
          {cancelState?.ok ? <div className="form-ok">{m.partnerContact.cancel}</div> : null}
        </div>
      ) : (
        <form action={requestAction} style={{ display: 'flex', gap: 10, alignItems: 'flex-end', flexWrap: 'wrap' }}>
          <input type="hidden" name="partnerId" value={partnerId} />
          <div className="field" style={{ gap: 4, flex: 1, minWidth: 220 }}>
            <label htmlFor="pc-email">{m.partnerContact.newEmail}</label>
            <input id="pc-email" name="email" type="email" className="input" dir="ltr" required />
          </div>
          <button className="btn btn-primary btn-sm" disabled={requestPending}>
            {requestPending ? m.dash.saving : m.partnerContact.sendCode}
          </button>
        </form>
      )}
      {!waitingFor && requestState?.error ? <div className="form-error">{requestState.error}</div> : null}

      <div className="created-row">
        <span className="muted">{m.profile.faculty}</span>
        <span>{faculty || m.partnerContact.none}</span>
      </div>
      <div className="created-row">
        <span className="muted">{m.profile.university}</span>
        <span>{university || m.partnerContact.none}</span>
      </div>

      <div className="created-row" style={{ borderTop: '1px solid var(--border)', paddingTop: 14 }}>
        <span className="muted">{m.partnerContact.passwordToggle}</span>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
          <span className="form-note">{passwordAllowed ? m.partnerContact.passwordToggleOn : m.partnerContact.passwordToggleOff}</span>
          <form action={togglePartnerPasswordChangeAction}>
            <input type="hidden" name="id" value={partnerId} />
            <button id="pw-toggle" className={`btn btn-sm ${passwordAllowed ? 'btn-ghost' : 'btn-primary'}`}>
              {passwordAllowed ? m.dash.pause : m.dash.activate}
            </button>
          </form>
        </span>
      </div>

      <div className="created-row" style={{ borderTop: '1px solid var(--border)', paddingTop: 14 }}>
        <span className="muted">{m.partnerContact.facebook}</span>
        <span dir="ltr">{facebook || m.partnerContact.none}</span>
      </div>
      <form action={facebookAction} style={{ display: 'flex', gap: 10, alignItems: 'flex-end', flexWrap: 'wrap' }}>
        <input type="hidden" name="partnerId" value={partnerId} />
        <div className="field" style={{ gap: 4, flex: 1, minWidth: 220 }}>
          <label htmlFor="pc-facebook">{m.partnerContact.newFacebook}</label>
          <input
            id="pc-facebook"
            name="facebook"
            className="input"
            dir="ltr"
            defaultValue={facebook || ''}
            placeholder="https://facebook.com/..."
          />
        </div>
        <button className="btn btn-primary btn-sm" disabled={facebookPending}>
          {facebookPending ? m.dash.saving : m.profile.save}
        </button>
      </form>
      {facebookState?.ok ? <div className="form-ok">{m.partnerContact.facebookSaved}</div> : null}
      {facebookState?.error ? <div className="form-error">{facebookState.error}</div> : null}
    </section>
  );
}
