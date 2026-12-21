'use client';

import { useActionState } from 'react';
import {
  changePasswordWithCodeAction,
  requestProfilePasswordCodeAction,
  updateAdminProfileAction,
  updatePartnerProfileAction,
  type ProfileState,
} from '@/app/actions/profile';
import type { Messages } from '@/lib/i18n';

export function ProfileDetailsForm({
  m,
  email,
  facebook,
  faculty,
  university,
}: {
  m: Messages;
  email: string | null;
  facebook: string | null;
  faculty?: string | null;
  university?: string | null;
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
      <div className="grid-2">
        <div className="field">
          <label htmlFor="pf-faculty">{m.profile.faculty}</label>
          <input id="pf-faculty" name="faculty" className="input" defaultValue={faculty || ''} maxLength={120} />
        </div>
        <div className="field">
          <label htmlFor="pf-university">{m.profile.university}</label>
          <input id="pf-university" name="university" className="input" defaultValue={university || ''} maxLength={120} />
        </div>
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

export function AdminProfileForm({
  m,
  user,
}: {
  m: Messages;
  user: { name: string; email: string; phone: string | null; facebook: string | null; faculty: string | null; university: string | null };
}) {
  const [state, action, pending] = useActionState(updateAdminProfileAction, null as ProfileState);

  return (
    <form action={action} className="panel" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div className="field">
        <label htmlFor="ad-name">{m.setup.name}</label>
        <input id="ad-name" name="name" className="input" defaultValue={user.name} maxLength={120} required />
      </div>
      <div className="field">
        <label htmlFor="ad-email">{m.profile.email}</label>
        <input id="ad-email" className="input" dir="ltr" defaultValue={user.email} disabled />
        <span className="form-note">{m.dash.loginEmail}</span>
      </div>
      <div className="field">
        <label htmlFor="ad-phone">{m.apply.phone}</label>
        <input id="ad-phone" name="phone" className="input" dir="ltr" defaultValue={user.phone || ''} maxLength={40} />
      </div>
      <div className="field">
        <label htmlFor="ad-facebook">{m.profile.facebook}</label>
        <input id="ad-facebook" name="facebook" className="input" dir="ltr" defaultValue={user.facebook || ''} placeholder="https://facebook.com/..." />
      </div>
      <div className="grid-2">
        <div className="field">
          <label htmlFor="ad-faculty">{m.profile.faculty}</label>
          <input id="ad-faculty" name="faculty" className="input" defaultValue={user.faculty || ''} maxLength={120} />
        </div>
        <div className="field">
          <label htmlFor="ad-university">{m.profile.university}</label>
          <input id="ad-university" name="university" className="input" defaultValue={user.university || ''} maxLength={120} />
        </div>
      </div>
      {state?.error ? <div className="form-error">{state.error}</div> : null}
      {state?.ok ? <div className="form-ok">{m.profile.saved}</div> : null}
      <button className="btn btn-primary btn-sm" disabled={pending} style={{ alignSelf: 'flex-start' }}>
        {pending ? m.dash.saving : m.profile.save}
      </button>
    </form>
  );
}
