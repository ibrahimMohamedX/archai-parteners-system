'use client';

import Link from 'next/link';
import { useActionState } from 'react';
import { ArrowRight } from 'lucide-react';
import { loginAction, setupAction, type AuthState } from '@/app/actions/auth';
import type { Messages } from '@/lib/i18n';

export function LoginForm({ m }: { m: Messages }) {
  const [state, action, pending] = useActionState(loginAction, null as AuthState);

  return (
    <form action={action} className="auth-form">
      <div className="field">
        <label htmlFor="identifier">{m.login.identifier}</label>
        <input
          id="identifier"
          name="identifier"
          type="text"
          className="input"
          required
          autoComplete="username"
          inputMode="email"
          dir="ltr"
        />
      </div>
      <div className="field">
        <label htmlFor="password">{m.login.password}</label>
        <input id="password" name="password" type="password" className="input" required autoComplete="current-password" dir="ltr" />
      </div>
      {state?.error ? <div className="form-error">{state.error}</div> : null}
      <button className="btn btn-primary btn-full" disabled={pending}>
        {pending ? m.login.submitting : m.login.submit}
        {pending ? null : <ArrowRight size={17} className="rtl-flip" />}
      </button>
      <Link className="link-quiet" href="/forgot-password" style={{ justifyContent: 'center' }}>
        {m.reset.forgotLink}
      </Link>
    </form>
  );
}

export function SetupForm({ m }: { m: Messages }) {
  const [state, action, pending] = useActionState(setupAction, null as AuthState);

  return (
    <form action={action} className="auth-form">
      <div className="field">
        <label htmlFor="name">{m.setup.name}</label>
        <input id="name" name="name" className="input" required minLength={2} autoComplete="name" />
      </div>
      <div className="field">
        <label htmlFor="email">{m.setup.email}</label>
        <input id="email" name="email" type="email" className="input" required autoComplete="email" dir="ltr" />
      </div>
      <div className="field">
        <label htmlFor="password">{m.setup.password}</label>
        <input id="password" name="password" type="password" className="input" required minLength={8} autoComplete="new-password" dir="ltr" />
        <span className="form-note">{m.setup.passwordHint}</span>
      </div>
      {state?.error ? <div className="form-error">{state.error}</div> : null}
      <button className="btn btn-primary btn-full" disabled={pending}>
        {pending ? m.setup.submitting : m.setup.submit}
      </button>
    </form>
  );
}
