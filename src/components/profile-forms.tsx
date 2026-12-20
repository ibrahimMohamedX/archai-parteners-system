'use client';

import { useActionState } from 'react';
import {
  changePasswordWithCodeAction,
  requestProfilePasswordCodeAction,
  updatePartnerProfileAction,
  type ProfileState,
} from '@/app/actions/profile';
import type { Messages } from '@/lib/i18n';

export function ProfileDetailsForm({
  m,
  email,
  facebook,
}: {
  m: Messages;
  email: string | null;
  facebook: string | null;
}) {
  const [state, action, pending] = useActionState(updatePartnerProfileAction, null as ProfileState);

  return (
    <form action={action} className="panel" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div className="field">
        <label htmlFor="pf-email">{m.profile.email}</label>
        <input
          id="pf-email"
          name="email"
          type="email"
          className="input"
          dir="ltr"
          defaultValue={email || ''}
          disabled={Boolean(email)}
        />
        {email ? <span className="form-note">{m.profile.locked}</span> : null}
      </div>
      <div className="field">
        <label htmlFor="pf-facebook">{m.profile.facebook}</label>
        <input
          id="pf-facebook"
          name="facebook"
          className="input"
          dir="ltr"
          placeholder="https://facebook.com/..."
          defaultValue={facebook || ''}
          disabled={Boolean(facebook)}
        />
        {facebook ? <span className="form-note">{m.profile.locked}</span> : <span className="form-note">{m.apply.facebookHint}</span>}
      </div>
      {state?.error ? <div className="form-error">{state.error}</div> : null}
      {state?.ok ? <div className="form-ok">{m.profile.saved}</div> : null}
      <button className="btn btn-primary btn-sm" disabled={pending} style={{ alignSelf: 'flex-start' }}>
        {pending ? m.dash.saving : m.profile.save}
      </button>
    </form>
  );
}

export function ProfilePasswordForm({ m, hasEmail }: { m: Messages; hasEmail: boolean }) {
  const [codeState, codeAction, codePending] = useActionState(requestProfilePasswordCodeAction, null as ProfileState);
  const [changeState, changeAction, changePending] = useActionState(changePasswordWithCodeAction, null as ProfileState);

  return (
    <div className="panel" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div>
        <h2 style={{ fontSize: 16 }}>{m.profile.passwordTitle}</h2>
        <p className="form-note">{m.profile.passwordSub}</p>
      </div>

      {hasEmail ? (
        <form action={codeAction} style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <button className="btn btn-ghost btn-sm" disabled={codePending} style={{ alignSelf: 'flex-start' }}>
            {codePending ? m.dash.saving : m.profile.sendCode}
          </button>
          {codeState?.ok ? <div className="form-ok">{m.profile.codeSent}</div> : null}
          {codeState?.error ? <div className="form-error">{codeState.error}</div> : null}
        </form>
      ) : (
        <span className="form-note">{m.profile.emailFirst}</span>
      )}

      <form action={changeAction} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div className="field">
          <label htmlFor="pf-code">{m.profile.code}</label>
          <input id="pf-code" name="code" className="input" inputMode="numeric" dir="ltr" maxLength={6} required />
        </div>
        <div className="field">
          <label htmlFor="pf-password">{m.profile.newPassword}</label>
          <input id="pf-password" name="password" type="password" className="input" dir="ltr" minLength={8} required autoComplete="new-password" />
        </div>
        {changeState?.error ? <div className="form-error">{changeState.error}</div> : null}
        {changeState?.ok ? <div className="form-ok">{m.profile.changed}</div> : null}
        <button className="btn btn-primary btn-sm" disabled={changePending} style={{ alignSelf: 'flex-start' }}>
          {changePending ? m.dash.saving : m.profile.change}
        </button>
      </form>
    </div>
  );
}
