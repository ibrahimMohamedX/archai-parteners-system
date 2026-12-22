'use client';

import { useActionState } from 'react';
import { Check, X } from 'lucide-react';
import {
  approveApplicationAction,
  rejectApplicationAction,
  type DecideState,
} from '@/app/actions/applications';
import type { Messages } from '@/lib/i18n';

export type ApplicationRow = {
  id: string;
  name: string;
  phone: string;
  email: string | null;
  facebook: string | null;
  faculty: string | null;
  university: string | null;
  note: string | null;
  created_at: string;
};

export function ApplicationActions({ application, m }: { application: ApplicationRow; m: Messages }) {
  const [state, action, pending] = useActionState(approveApplicationAction, null as DecideState);

  if (state?.ok) {
    return (
      <div className="created-box" style={{ flexBasis: '100%' }}>
        <b>{m.apply.approved}</b>
        <span className="muted">{m.apply.sendHint}</span>
        <div>
          {m.apply.code}: <code dir="ltr">{state.code}</code>
        </div>
        <div>
          {m.apply.loginEmail}: <code dir="ltr">{state.loginEmail}</code>
        </div>
        <div>
          {m.apply.tempPassword}: <code dir="ltr">{state.password}</code>
        </div>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', gap: 8, marginInlineStart: 'auto' }}>
      <form action={action}>
        <input type="hidden" name="id" value={application.id} />
        <button className="btn btn-primary btn-sm" disabled={pending}>
          <Check size={14} />
          {pending ? m.dash.saving : m.apply.approve}
        </button>
      </form>
      <form action={rejectApplicationAction}>
        <input type="hidden" name="id" value={application.id} />
        <button className="btn btn-ghost btn-sm">
          <X size={14} />
          {m.apply.reject}
        </button>
      </form>
    </div>
  );
}
