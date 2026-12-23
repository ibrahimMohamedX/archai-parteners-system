'use client';

import { useActionState } from 'react';
import { Check, MessageCircle, X } from 'lucide-react';
import {
  approveApplicationAction,
  rejectApplicationAction,
  type DecideState,
} from '@/app/actions/applications';
import type { Messages } from '@/lib/i18n';
import { waLink } from '@/lib/whatsapp';
import { toEgyptMobile } from '@/lib/phone';

export type ApplicationRow = {
  id: string;
  name: string;
  phone: string;
  email: string | null;
  facebook: string | null;
  faculty: string | null;
  university: string | null;
  note: string | null;
  status?: string;
  created_at: string;
};

export function ApplicationActions({ application, m }: { application: ApplicationRow; m: Messages }) {
  const [state, action, pending] = useActionState(approveApplicationAction, null as DecideState);

  if (state?.ok) {
    const wa = state.welcome ? waLink(application.phone, state.welcome) : null;
    const mobile = toEgyptMobile(application.phone);

    return (
      <div className="created-box app-approved" style={{ flexBasis: '100%' }}>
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
        {wa ? (
          <a className="btn wa-btn" href={wa} target="_blank" rel="noopener noreferrer" style={{ alignSelf: 'flex-start' }}>
            <MessageCircle size={17} />
            {m.apply.sendOnWhatsapp}
          </a>
        ) : (
          <span className="form-error">{m.apply.phoneNeedsFix}</span>
        )}
        <span className="form-note">{mobile.ok ? m.apply.sendOnWhatsappHint : `${application.phone} — ${m.apply.phoneInvalidShort}`}</span>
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
