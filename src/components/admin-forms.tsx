'use client';

import { useActionState, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Plus, QrCode, UserPlus, X } from 'lucide-react';
import { createPartnerAction, type PartnerFormState } from '@/app/actions/partners';
import { createAdminAction, type TeamFormState } from '@/app/actions/team';
import type { Messages } from '@/lib/i18n';
import { Modal } from './modal';
import { CopyButton } from './copy-button';

function useOrigin(initial: string) {
  const [origin, setOrigin] = useState(initial);
  useEffect(() => {
    if (!initial && typeof window !== 'undefined') setOrigin(window.location.origin);
  }, [initial]);
  return origin;
}

export function AddPartner({ m, siteUrl }: { m: Messages; siteUrl: string }) {
  const [open, setOpen] = useState(false);
  const [state, action, pending] = useActionState(createPartnerAction, null as PartnerFormState);
  const router = useRouter();
  useEffect(() => {
    if (state?.ok) router.refresh();
  }, [state, router]);

  const origin = useOrigin(siteUrl);
  const link = state?.partner ? `${origin}/r/${state.partner.code}` : '';
  const qr = state?.partner ? `/api/qr/${state.partner.code}` : null;

  useEffect(() => {
    if (state?.ok) setOpen(true);
  }, [state?.ok]);

  if (!open) {
    return (
      <button type="button" className="btn btn-primary" onClick={() => setOpen(true)}>
        <Plus size={16} />
        {m.dash.addPartner}
      </button>
    );
  }

  return (
    <Modal onClose={() => setOpen(false)} ariaLabel={m.dash.addPartner} className="panel modal-panel">
      <div className="panel-head">
        <div>
          <h2>{m.dash.addPartner}</h2>
          <p className="form-note" style={{ marginTop: 4 }}>{m.dash.partnerEmailHint}</p>
        </div>
        <button type="button" className="icon-btn" onClick={() => setOpen(false)} aria-label={m.common.close}>
          <X size={16} />
        </button>
      </div>

      {state?.ok && state.partner ? (
        <div className="created-box">
          <b>{m.dash.partnerCreated}</b>
          <span className="form-note">{m.dash.partnerCreatedBody}</span>
          <div className="created-row">
            <span className="muted">{m.dash.yourCode}</span>
            <code>{state.partner.code}</code>
          </div>
          <div className="created-row">
            <span className="muted">{m.dash.yourLink}</span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, minWidth: 0 }}>
              <code style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{link}</code>
              <CopyButton value={link} label={m.common.copy} copiedLabel={m.common.copied} />
            </span>
          </div>
          {state.loginEmail ? (
            <div className="created-row">
              <span className="muted">{m.dash.loginEmail}</span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, minWidth: 0 }}>
                <code style={{ overflow: 'hidden', textOverflow: 'ellipsis' }} dir="ltr">
                  {state.loginEmail}
                </code>
                <CopyButton value={state.loginEmail} label={m.common.copy} copiedLabel={m.common.copied} />
              </span>
            </div>
          ) : null}
          {state.loginPassword ? (
            <>
              <div className="created-row">
                <span className="muted">{m.dash.tempPassword}</span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <code>{state.loginPassword}</code>
                  <CopyButton value={state.loginPassword} label={m.common.copy} copiedLabel={m.common.copied} />
                </span>
              </div>
              <span className="form-note">{m.dash.tempPasswordOnce}</span>
            </>
          ) : null}
          {qr ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginTop: 4 }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={qr} alt="QR" width={96} height={96} style={{ borderRadius: 8, background: '#fff', padding: 4 }} />
              <a className="btn btn-ghost btn-sm" href={qr} download={`archai-partner-${state.partner.code}.png`} target="_blank" rel="noopener">
                <QrCode size={15} />
                {m.dash.downloadQr}
              </a>
            </div>
          ) : null}
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => setOpen(false)} style={{ alignSelf: 'flex-start' }}>
            {m.common.close}
          </button>
        </div>
      ) : (
        <form action={action} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="grid-2">
            <div className="field">
              <label htmlFor="p-name">{m.dash.partnerName}</label>
              <input id="p-name" name="name" className="input" required minLength={2} />
            </div>
            <div className="field">
              <label htmlFor="p-phone">{m.dash.partnerPhone}</label>
              <input id="p-phone" name="phone" className="input" inputMode="tel" dir="ltr" />
            </div>
            <div className="field">
              <label htmlFor="p-email">
                {m.dash.partnerEmail} <span className="optional">{m.common.optional}</span>
              </label>
              <input id="p-email" name="email" type="email" className="input" dir="ltr" />
            </div>
            <div className="field">
              <label htmlFor="p-password">
                {m.dash.partnerPassword} <span className="optional">{m.common.optional}</span>
              </label>
              <input id="p-password" name="password" type="text" className="input" minLength={8} dir="ltr" />
              <span className="form-note">{m.dash.partnerPasswordHint}</span>
            </div>
          </div>
          {state?.error ? <div className="form-error">{state.error}</div> : null}
          <button className="btn btn-primary" disabled={pending} style={{ alignSelf: 'flex-start' }}>
            <UserPlus size={16} />
            {pending ? m.dash.creating : m.dash.createPartner}
          </button>
        </form>
      )}
    </Modal>
  );
}

export function AddAdmin({ m }: { m: Messages }) {
  const [open, setOpen] = useState(false);
  const [state, action, pending] = useActionState(createAdminAction, null as TeamFormState);

  if (!open) {
    return (
      <button type="button" className="btn btn-primary" onClick={() => setOpen(true)}>
        <Plus size={16} />
        {m.dash.addAdmin}
      </button>
    );
  }

  return (
    <Modal onClose={() => setOpen(false)} ariaLabel={m.dash.addAdmin} className="panel modal-panel">
      <div className="panel-head">
        <h2>{m.dash.addAdmin}</h2>
        <button type="button" className="icon-btn" onClick={() => setOpen(false)} aria-label={m.common.close}>
          <X size={16} />
        </button>
      </div>
      <form action={action} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div className="grid-2">
          <div className="field">
            <label htmlFor="a-name">{m.setup.name}</label>
            <input id="a-name" name="name" className="input" required minLength={2} />
          </div>
          <div className="field">
            <label htmlFor="a-email">{m.setup.email}</label>
            <input id="a-email" name="email" type="email" className="input" required dir="ltr" />
          </div>
        </div>
        <div className="field">
          <label htmlFor="a-password">{m.setup.password}</label>
          <input id="a-password" name="password" type="password" className="input" required minLength={8} dir="ltr" />
          <span className="form-note">{m.setup.passwordHint}</span>
        </div>
        {state?.error ? <div className="form-error">{state.error}</div> : null}
        {state?.ok ? <div className="created-box">{m.dash.saved}</div> : null}
        <button className="btn btn-primary" disabled={pending} style={{ alignSelf: 'flex-start' }}>
          <UserPlus size={16} />
          {pending ? m.dash.creating : m.dash.createAdmin}
        </button>
      </form>
    </Modal>
  );
}
