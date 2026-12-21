'use client';

import { useState } from 'react';
import { Modal } from './modal';

/**
 * A destructive button with its own confirm dialog. It used to call window.confirm,
 * which automated clients dismiss, so the action silently never ran.
 */
export function ConfirmButton({
  children,
  message,
  className,
  title,
  ariaLabel,
  confirmLabel,
  cancelLabel,
}: {
  children: React.ReactNode;
  message: string;
  className?: string;
  title?: string;
  ariaLabel?: string;
  confirmLabel?: string;
  cancelLabel?: string;
}) {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<HTMLFormElement | null>(null);

  return (
    <>
      <button
        type="button"
        className={className}
        title={title}
        aria-label={ariaLabel || title}
        onClick={(event) => {
          setForm(event.currentTarget.closest('form'));
          setOpen(true);
        }}
      >
        {children}
      </button>

      {open ? (
        <Modal onClose={() => setOpen(false)} ariaLabel={title || message}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <p style={{ margin: 0, lineHeight: 1.6 }}>{message}</p>
            <div className="modal-actions">
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setOpen(false)}>
                {cancelLabel || 'إلغاء'}
              </button>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => {
                  setOpen(false);
                  form?.requestSubmit();
                }}
              >
                {confirmLabel || 'تأكيد'}
              </button>
            </div>
          </div>
        </Modal>
      ) : null}
    </>
  );
}
