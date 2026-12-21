'use client';

import { useEffect, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { X } from 'lucide-react';
import { updateLeadStatusAction } from '@/app/actions/leads';
import { LEAD_STATUSES, type LeadStatus } from '@/lib/types';
import type { Messages } from '@/lib/i18n';

export function LeadStatusSelect({
  id,
  status,
  labels,
  m,
}: {
  id: string;
  status: LeadStatus;
  labels: Record<LeadStatus, string>;
  m: Messages;
}) {
  const [wonOpen, setWonOpen] = useState(false);
  const [current, setCurrent] = useState<LeadStatus>(status);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const router = useRouter();

  // Follow the server's value when it lands, so the row and the control never disagree.
  useEffect(() => {
    setCurrent(status);
  }, [status]);

  function save(next: LeadStatus, value?: string) {
    const data = new FormData();
    data.set('id', id);
    data.set('status', next);
    data.set('current', current);
    if (value !== undefined) data.set('value', value);
    setCurrent(next);
    setError(null);
    start(async () => {
      const result = await updateLeadStatusAction(data);
      if (result && !result.ok) {
        setError(result.error || null);
        setCurrent(status);
      }
      router.refresh();
    });
  }

  return (
    <>
      <select
        name="status"
        value={current}
        aria-label="status"
        disabled={pending}
        className={`status-select status-${current}`}
        onChange={(event) => {
          const value = event.target.value as LeadStatus;
          if (value === 'won') {
            event.target.value = current;
            setWonOpen(true);
            return;
          }
          save(value);
        }}
      >
        {LEAD_STATUSES.map((value) => (
          <option key={value} value={value} disabled={current === 'won' && value !== 'won' && value !== 'lost'}>
            {labels[value]}
          </option>
        ))}
      </select>
      {error ? (
        <div className="form-error" style={{ marginTop: 6, fontSize: 12 }} role="alert">
          {error}
        </div>
      ) : null}

      {wonOpen ? (
        <div className="modal-backdrop" onClick={() => setWonOpen(false)}>
          <div className="modal" onClick={(event) => event.stopPropagation()}>
            <div className="modal-head">
              <h2>{m.projects.winTitle}</h2>
              <button type="button" className="icon-btn" onClick={() => setWonOpen(false)} aria-label={m.common.close}>
                <X size={16} />
              </button>
            </div>
            <form
              onSubmit={(event) => {
                event.preventDefault();
                const form = event.currentTarget;
                const value = String(new FormData(form).get('value') || '');
                setWonOpen(false);
                save('won', value);
              }}
              style={{ display: 'flex', flexDirection: 'column', gap: 12 }}
            >
              <input type="hidden" name="id" value={id} />
              <input type="hidden" name="status" value="won" />
              <div className="field">
                <label htmlFor={`win-value-${id}`}>
                  {m.projects.value} <span className="optional">{m.common.optional}</span>
                </label>
                <input id={`win-value-${id}`} name="value" className="input" inputMode="decimal" dir="ltr" />
                <span className="form-note">{m.projects.winHint}</span>
              </div>
              <div className="modal-actions">
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => setWonOpen(false)}>
                  {m.common.cancel}
                </button>
                <button className="btn btn-primary btn-sm">{m.projects.winSave}</button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </>
  );
}
