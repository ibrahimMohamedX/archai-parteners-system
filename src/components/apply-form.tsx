'use client';

import { useActionState, useState } from 'react';
import { applyAsPartnerAction, type ApplyState } from '@/app/actions/applications';
import type { Messages } from '@/lib/i18n';

export function ApplyForm({ m }: { m: Messages }) {
  const [state, action, pending] = useActionState(applyAsPartnerAction, null as ApplyState);
  const [localError, setLocalError] = useState<string | null>(null);

  if (state?.ok) {
    return <div className="form-ok">{m.apply.done}</div>;
  }

  return (
    <form
      action={action}
      className="auth-form"
      noValidate
      onSubmit={(event) => {
        const data = new FormData(event.currentTarget);
        const name = String(data.get('name') || '').trim();
        const phone = String(data.get('phone') || '').trim();
        const digits = phone.replace(/[٠-٩۰-۹]/g, (d) => { const a = '٠١٢٣٤٥٦٧٨٩'.indexOf(d); return a >= 0 ? String(a) : String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)); }).replace(/\D/g, '');
        const faculty = String(data.get('faculty') || '').trim();
        const university = String(data.get('university') || '').trim();
        // Say which field is missing, not a generic line about name and phone.
        if (name.length < 2 || digits.length < 8) {
          event.preventDefault();
          setLocalError(m.common.errRequired);
          return;
        }
        if (faculty.length < 2) {
          event.preventDefault();
          setLocalError(m.apply.errFaculty);
          return;
        }
        if (university.length < 2) {
          event.preventDefault();
          setLocalError(m.apply.errUniversity);
          return;
        }
        setLocalError(null);
      }}
    >
      {/* Bots fill this; people never see it. */}
      <input className="hp-field" name="website" type="text" tabIndex={-1} autoComplete="off" aria-hidden="true" />
      <div className="field">
        <label htmlFor="ap-name">{m.apply.name}</label>
        <input id="ap-name" name="name" className="input" required minLength={2} maxLength={80} />
      </div>
      <div className="field">
        <label htmlFor="ap-phone">{m.apply.phone}</label>
        <input id="ap-phone" name="phone" className="input" dir="ltr" inputMode="tel" required minLength={8} maxLength={20} />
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
          <input id="ap-faculty" name="faculty" className="input" required minLength={2} maxLength={120} />
        </div>
        <div className="field">
          <label htmlFor="ap-university">{m.profile.university}</label>
          <input id="ap-university" name="university" className="input" required minLength={2} maxLength={120} />
        </div>
      </div>
      <div className="field">
        <label htmlFor="ap-note">
          {m.apply.note} <span className="muted">({m.common.optional})</span>
        </label>
        <textarea id="ap-note" name="note" className="textarea" rows={3} maxLength={500} />
      </div>
      {localError ? <div className="form-error">{localError}</div> : null}
      {state?.error ? <div className="form-error">{state.error}</div> : null}
      <button className="btn btn-primary btn-full" disabled={pending}>
        {pending ? m.apply.submitting : m.apply.submit}
      </button>
    </form>
  );
}
