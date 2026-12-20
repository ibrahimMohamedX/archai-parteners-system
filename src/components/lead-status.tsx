'use client';

import { useEffect, useState } from 'react';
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
  const router = useRouter();

  // Once the status lands, the page shows it without a manual refresh.
  useEffect(() => {
    router.refresh();
  }, [router, status]);

  return (
    <>
      <form action={updateLeadStatusAction}>
        <input type="hidden" name="id" value={id} />
        <select
          name="status"
          defaultValue={status}
          disabled={status === 'won'}
          aria-label="status"
          className={`status-select status-${status}`}
          onChange={(event) => {
            const value = event.target.value as LeadStatus;
            if (value === 'won') {
              event.target.value = status;
              setWonOpen(true);
              return;
            }
            event.currentTarget.form?.requestSubmit();
            setTimeout(() => router.refresh(), 400);
          }}
        >
          {LEAD_STATUSES.map((value) => (
            <option key={value} value={value}>
              {labels[value]}
            </option>
          ))}
        </select>
      </form>

      {wonOpen ? (
        <div className="modal-backdrop" onClick={() => setWonOpen(false)}>
          <div className="modal" onClick={(event) => event.stopPropagation()}>
            <div className="modal-head">
              <h2>{m.projects.winTitle}</h2>
              <button type="button" className="icon-btn" onClick={() => setWonOpen(false)} aria-label={m.common.close}>
                <X size={16} />
              </button>
            </div>
            <form action={updateLeadStatusAction} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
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
