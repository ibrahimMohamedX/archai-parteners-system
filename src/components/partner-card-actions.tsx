'use client';

import { useActionState, useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { KeyRound, Pencil, RefreshCw, Trash2, X } from 'lucide-react';
import {
  deletePartnerAction,
  resetPartnerPasswordAction,
  rotatePartnerCodeAction,
  updatePartnerAction,
  type PartnerEditState,
  type ResetState,
} from '@/app/actions/partners';
import type { Messages } from '@/lib/i18n';
import { CopyButton } from './copy-button';
import { ConfirmButton } from './confirm-button';

type Partner = { id: string; name: string; phone: string; email: string | null; leads_count: number };

export function PartnerCardActions({ m, partner }: { m: Messages; partner: Partner }) {
  const [editOpen, setEditOpen] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);
  const [editState, editAction, editPending] = useActionState(updatePartnerAction, null as PartnerEditState);
  const router = useRouter();
  useEffect(() => {
    if (editState?.ok) router.refresh();
  }, [editState, router]);

  const [resetRun, setResetRun] = useState(0);

  return (
    <>
      <div className="partner-actions">
        <button
          type="button"
          className="icon-btn"
          title={m.dash.edit}
          aria-label={m.dash.edit}
          onClick={() => {
            setEditOpen(true);
          }}
        >
          <Pencil size={15} />
        </button>
        <button
          type="button"
          className="icon-btn"
          title={m.dash.resetPassword}
          aria-label={m.dash.resetPassword}
          onClick={() => {
            // A fresh dialog each time: the previous password must not reappear.
            setResetRun((run) => run + 1);
            setResetOpen(true);
          }}
        >
          <KeyRound size={15} />
        </button>
        <form action={rotatePartnerCodeAction}>
          <input type="hidden" name="id" value={partner.id} />
          <ConfirmButton className="icon-btn" message={m.dash.rotateCodeConfirm} title={m.dash.rotateCode}>
            <RefreshCw size={15} />
          </ConfirmButton>
        </form>
        <form action={deletePartnerAction}>
          <input type="hidden" name="id" value={partner.id} />
          <ConfirmButton className="icon-btn" message={m.dash.deletePartnerConfirm} title={m.dash.deletePartner}>
            <Trash2 size={15} />
          </ConfirmButton>
        </form>
      </div>

      {editOpen ? (
        <div className="modal-backdrop" onClick={() => setEditOpen(false)}>
          <div className="modal" onClick={(event) => event.stopPropagation()}>
            <div className="modal-head">
              <div>
                <h2>{m.dash.editPartner}</h2>
                <p className="form-note" style={{ marginTop: 4 }}>
                  {partner.name}
                </p>
              </div>
              <button type="button" className="icon-btn" onClick={() => setEditOpen(false)} aria-label={m.common.close}>
                <X size={16} />
              </button>
            </div>

            <form action={editAction} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <input type="hidden" name="id" value={partner.id} />
              <div className="field">
                <label htmlFor={`e-name-${partner.id}`}>{m.setup.name}</label>
                <input id={`e-name-${partner.id}`} name="name" className="input" defaultValue={partner.name} required minLength={2} />
              </div>
              <div className="field">
                <label htmlFor={`e-phone-${partner.id}`}>{m.dash.phone}</label>
                <input
                  id={`e-phone-${partner.id}`}
                  name="phone"
                  className="input"
                  defaultValue={partner.phone}
                  inputMode="tel"
                  dir="ltr"
                />
              </div>
              <div className="field">
                <label htmlFor={`e-email-${partner.id}`}>
                  {m.setup.email} <span className="optional">{m.common.optional}</span>
                </label>
                <input
                  id={`e-email-${partner.id}`}
                  name="email"
                  type="email"
                  className="input"
                  defaultValue={partner.email || ''}
                  dir="ltr"
                />
              </div>
              {editState?.error ? <div className="form-error">{editState.error}</div> : null}
              {editState?.ok ? <div className="form-ok">{m.dash.saved}</div> : null}
              <div className="modal-actions">
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => setEditOpen(false)}>
                  {m.common.cancel}
                </button>
                <button className="btn btn-primary btn-sm" disabled={editPending}>
                  {editPending ? m.dash.saving : m.dash.saveChanges}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}

      {resetOpen ? (
        <div className="modal-backdrop" onClick={() => setResetOpen(false)}>
          <div className="modal" onClick={(event) => event.stopPropagation()}>
            <ResetPasswordDialog key={resetRun} m={m} partner={partner} onClose={() => setResetOpen(false)} />
          </div>
        </div>
      ) : null}
    </>
  );
}

function ResetPasswordDialog({
  m,
  partner,
  onClose,
}: {
  m: Messages;
  partner: Partner;
  onClose: () => void;
}) {
  const [resetState, resetAction, resetPending] = useActionState(resetPartnerPasswordAction, null as ResetState);

  return (
    <>
      <div className="modal-head">
        <div>
          <h2>{m.dash.resetPassword}</h2>
          <p className="form-note" style={{ marginTop: 4 }}>
            {partner.name}
          </p>
        </div>
        <button type="button" className="icon-btn" onClick={onClose} aria-label={m.common.close}>
          <X size={16} />
        </button>
      </div>

      {resetState?.ok && resetState.password ? (
        <div className="created-box">
          <b>{m.dash.resetPasswordDone}</b>
          <div className="created-row">
            <span className="muted">{m.dash.tempPassword}</span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <code>{resetState.password}</code>
              <CopyButton value={resetState.password} label={m.common.copy} copiedLabel={m.common.copied} />
            </span>
          </div>
          <span className="form-note">{m.dash.resetPasswordOnce}</span>
          <button type="button" className="btn btn-ghost btn-sm" onClick={onClose} style={{ alignSelf: 'flex-start' }}>
            {m.common.close}
          </button>
        </div>
      ) : (
        <form action={resetAction} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <input type="hidden" name="id" value={partner.id} />
          <p className="form-note">{m.dash.resetPasswordHint}</p>
          {resetState?.error ? <div className="form-error">{resetState.error}</div> : null}
          <div className="modal-actions">
            <button type="button" className="btn btn-ghost btn-sm" onClick={onClose}>
              {m.common.cancel}
            </button>
            <button className="btn btn-primary btn-sm" disabled={resetPending}>
              {resetPending ? m.dash.saving : m.dash.resetPassword}
            </button>
          </div>
        </form>
      )}
    </>
  );
}
