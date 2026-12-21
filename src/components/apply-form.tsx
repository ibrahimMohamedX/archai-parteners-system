'use client';

import { useActionState } from 'react';
import { applyAsPartnerAction, type ApplyState } from '@/app/actions/applications';
import type { Messages } from '@/lib/i18n';

export function ApplyForm({ m }: { m: Messages }) {
  const [state, action, pending] = useActionState(applyAsPartnerAction, null as ApplyState);

  if (state?.ok) {
    return <div className="form-ok">{m.apply.done}</div>;
  }

  return (
    <form action={action} className="auth-form">
      <div className="field">
        <label htmlFor="ap-name">{m.apply.name}</label>
        <input id="ap-name" name="name" className="input" required minLength={2} maxLength={80} />
      </div>
      <div className="field">
        <label htmlFor="ap-phone">{m.apply.phone}</label>
        <input id="ap-phone" name="phone" className="input" dir="ltr" inputMode="tel" required minLength={8} />
      </div>
      <div className="field">
        <label htmlFor="ap-email">
          {m.apply.email} <span className="muted">({m.common.optional})</span>
        </label>
        <input id="ap-email" name="email" type="email" className="input" dir="ltr" autoComplete="email" />
      </div>
      <div className="field">
        <label htmlFor="ap-facebook">
          {m.apply.facebook} <span className="muted">({m.common.optional})</span>
        </label>
        <input id="ap-facebook" name="facebook" className="input" dir="ltr" placeholder="https://facebook.com/..." />
      </div>
      <div className="grid-2">
        <div className="field">
          <label htmlFor="ap-faculty">{m.profile.faculty}</label>
          <input id="ap-faculty" name="faculty" className="input" maxLength={120} />
        </div>
        <div className="field">
          <label htmlFor="ap-university">{m.profile.university}</label>
          <input id="ap-university" name="university" className="input" maxLength={120} />
        </div>
      </div>
      <div className="field">
        <label htmlFor="ap-note">
          {m.apply.note} <span className="muted">({m.common.optional})</span>
        </label>
        <textarea id="ap-note" name="note" className="textarea" rows={3} maxLength={500} />
      </div>
      {state?.error ? <div className="form-error">{state.error}</div> : null}
      <button className="btn btn-primary btn-full" disabled={pending}>
        {pending ? m.apply.submitting : m.apply.submit}
      </button>
    </form>
  );
}
