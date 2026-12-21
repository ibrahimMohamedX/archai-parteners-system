'use client';

import { useActionState, useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { KeyRound, Pencil, Trash2, X } from 'lucide-react';
import {
  deleteAdminAction,
  resetAdminPasswordAction,
  updateAdminAction,
  type AdminEditState,
  type AdminResetState,
} from '@/app/actions/team';
import type { Messages } from '@/lib/i18n';
import { CopyButton } from './copy-button';
import { ConfirmButton } from './confirm-button';

export function TeamRowActions({
  m,
  admin,
  isSelf,
}: {
  m: Messages;
  admin: { id: string; name: string; email: string };
  isSelf: boolean;
}) {
  const [editOpen, setEditOpen] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);
  const [editState, editAction, editPending] = useActionState(updateAdminAction, null as AdminEditState);
  const router = useRouter();
  useEffect(() => {
    if (editState?.ok) router.refresh();
  }, [editState, router]);

  const [resetRun, setResetRun] = useState(0);

  return (
    <div className="cell-actions">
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
          setResetOpen(true);
        }}
      >
        <KeyRound size={15} />
      </button>
      {isSelf ? null : (
        <form action={deleteAdminAction}>
          <input type="hidden" name="id" value={admin.id} />
          <ConfirmButton className="icon-btn" message={m.dash.deleteAdminConfirm} title={m.dash.deleteAdmin}>
            <Trash2 size={15} />
          </ConfirmButton>
        </form>
      )}

      {editOpen ? (
        <div className="modal-backdrop" onClick={() => setEditOpen(false)}>
          <div className="modal" onClick={(event) => event.stopPropagation()}>
            <div className="modal-head">
              <div>
                <h2>{m.dash.editAdmin}</h2>
                <p className="form-note" style={{ marginTop: 4 }}>
                  {admin.name}
                </p>
              </div>
              <button type="button" className="icon-btn" onClick={() => setEditOpen(false)} aria-label={m.common.close}>
                <X size={16} />
              </button>
            </div>

            <form action={editAction} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <input type="hidden" name="id" value={admin.id} />
              <div className="field">
                <label htmlFor={`a-name-${admin.id}`}>{m.setup.name}</label>
                <input id={`a-name-${admin.id}`} name="name" className="input" defaultValue={admin.name} required minLength={2} />
              </div>
              <div className="field">
                <label htmlFor={`a-email-${admin.id}`}>{m.setup.email}</label>
                <input
                  id={`a-email-${admin.id}`}
                  name="email"
                  type="email"
                  className="input"
                  defaultValue={admin.email}
                  required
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
            <ResetAdminDialog key={resetRun} m={m} admin={admin} onClose={() => setResetOpen(false)} />
          </div>
        </div>
      ) : null}
    </div>
  );
}

function ResetAdminDialog({
  m,
  admin,
  onClose,
}: {
  m: Messages;
  admin: { id: string; name: string };
  onClose: () => void;
}) {
  const [resetState, resetAction, resetPending] = useActionState(resetAdminPasswordAction, null as AdminResetState);

  return (
    <>
      <div className="modal-head">
        <div>
          <h2>{m.dash.resetPassword}</h2>
          <p className="form-note" style={{ marginTop: 4 }}>
            {admin.name}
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
          <input type="hidden" name="id" value={admin.id} />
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
