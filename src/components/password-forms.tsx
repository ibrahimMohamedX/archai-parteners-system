'use client';

import Link from 'next/link';
import { useActionState } from 'react';
import { requestResetAction, resetPasswordAction, type RequestState, type ResetState } from '@/app/actions/password';
import type { Messages } from '@/lib/i18n';

export function ForgotPasswordForm({ m, emailReady }: { m: Messages; emailReady: boolean }) {
  const [state, action, pending] = useActionState(requestResetAction, null as RequestState);

  if (state?.ok) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div className="form-ok">{state.emailConfigured ? m.reset.sent : m.reset.sentToAdmin}</div>
        {state.emailConfigured ? (
          <Link className="btn btn-primary" href="/reset-password">
            {m.reset.haveCode}
          </Link>
        ) : null}
        <span className="form-note">{m.reset.checkSpam}</span>
      </div>
    );
  }

  return (
    <form action={action} className="auth-form">
      <div className="field">
        <label htmlFor="fp-email">{m.setup.email}</label>
        <input id="fp-email" name="email" type="email" className="input" dir="ltr" required autoComplete="email" />
      </div>
      {state?.error ? <div className="form-error">{state.error}</div> : null}
      {!emailReady ? <span className="form-note">{m.reset.notConfiguredNote}</span> : null}
      <button className="btn btn-primary" disabled={pending}>
        {pending ? m.dash.saving : m.reset.sendCode}
      </button>
    </form>
  );
}

export function ResetPasswordForm({ m, email }: { m: Messages; email: string }) {
  const [state, action, pending] = useActionState(resetPasswordAction, null as ResetState);

  return (
    <form action={action} className="auth-form">
      <div className="field">
        <label htmlFor="rp-email">{m.setup.email}</label>
        <input id="rp-email" name="email" type="email" className="input" dir="ltr" defaultValue={email} required autoComplete="email" />
      </div>
      <div className="field">
        <label htmlFor="rp-code">{m.reset.codeLabel}</label>
        <input id="rp-code" name="code" className="input" inputMode="numeric" dir="ltr" maxLength={6} required />
      </div>
      <div className="field">
        <label htmlFor="rp-password">{m.reset.newPassword}</label>
        <input id="rp-password" name="password" type="password" className="input" dir="ltr" minLength={8} required autoComplete="new-password" />
        <span className="form-note">{m.setup.passwordHint}</span>
      </div>
      {state?.error ? <div className="form-error">{state.error}</div> : null}
      <button className="btn btn-primary" disabled={pending}>
        {pending ? m.dash.saving : m.reset.resetSubmit}
      </button>
    </form>
  );
}
