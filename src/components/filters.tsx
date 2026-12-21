'use client';

import { Select } from '@/components/select';
import { useRouter, useSearchParams } from 'next/navigation';
import { Search } from 'lucide-react';
import { LEAD_STATUSES, type LeadStatus } from '@/lib/types';

export function LeadFilters({
  statusLabels,
  partnerOptions,
  allStatuses,
  allPartners,
  searchPlaceholder,
  trackLabels,
  trackCounts,
  showPartnerFilter = true,
}: {
  statusLabels: Record<LeadStatus, string>;
  partnerOptions: { id: string; name: string }[];
  showPartnerFilter?: boolean;
  allStatuses: string;
  allPartners: string;
  searchPlaceholder: string;
  trackLabels: { label: string; all: string; embedded: string; software: string; none: string };
  trackCounts?: { embedded: number; software: number; none: number };
}) {
  const router = useRouter();
  const params = useSearchParams();

  function update(key: string, value: string) {
    const next = new URLSearchParams(params.toString());
    if (value && value !== 'all') next.set(key, value);
    else next.delete(key);
    router.push(`/dashboard/leads${next.toString() ? `?${next.toString()}` : ''}`);
  }

  return (
    <div className="toolbar">
      <form
        className="search"
        onSubmit={(event) => {
          event.preventDefault();
          const value = new FormData(event.currentTarget).get('q');
          update('q', String(value || ''));
        }}
      >
        <Search size={16} />
        <input name="q" defaultValue={params.get('q') || ''} placeholder={searchPlaceholder} aria-label={searchPlaceholder} />
      </form>
      <Select
        defaultValue={params.get('status') || 'all'}
        aria-label={allStatuses}
        onChange={(event) => update('status', event.target.value)}
      >
        <option value="all">{allStatuses}</option>
        {LEAD_STATUSES.map((value) => (
          <option key={value} value={value}>
            {statusLabels[value]}
          </option>
        ))}
      </Select>
      <Select
        defaultValue={params.get('track') || 'all'}
        aria-label={trackLabels.label}
        onChange={(event) => update('track', event.target.value)}
      >
        <option value="all">{trackLabels.all}</option>
        <option value="embedded">
          {trackLabels.embedded}
          {trackCounts ? ` (${trackCounts.embedded})` : ''}
        </option>
        <option value="software">
          {trackLabels.software}
          {trackCounts ? ` (${trackCounts.software})` : ''}
        </option>
        <option value="none">
          {trackLabels.none}
          {trackCounts ? ` (${trackCounts.none})` : ''}
        </option>
      </Select>
      {showPartnerFilter ? (
      <Select
        defaultValue={params.get('partner') || 'all'}
        aria-label={allPartners}
        onChange={(event) => update('partner', event.target.value)}
      >
        <option value="all">{allPartners}</option>
        {partnerOptions.map((partner) => (
          <option key={partner.id} value={partner.id}>
            {partner.name}
          </option>
        ))}
      </Select>
      ) : null}
    </div>
  );
}
