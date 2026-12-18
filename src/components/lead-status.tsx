'use client';

import { updateLeadStatusAction } from '@/app/actions/leads';
import { LEAD_STATUSES, type LeadStatus } from '@/lib/types';

export function LeadStatusSelect({ id, status, labels }: { id: string; status: LeadStatus; labels: Record<LeadStatus, string> }) {
  return (
    <form action={updateLeadStatusAction}>
      <input type="hidden" name="id" value={id} />
      <select
        name="status"
        defaultValue={status}
        aria-label="status"
        className={`status-select status-${status}`}
        onChange={(event) => event.currentTarget.form?.requestSubmit()}
      >
        {LEAD_STATUSES.map((value) => (
          <option key={value} value={value}>
            {labels[value]}
          </option>
        ))}
      </select>
    </form>
  );
}
