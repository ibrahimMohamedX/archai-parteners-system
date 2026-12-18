'use client';

import { useEffect, useState } from 'react';
import { CopyButton } from './copy-button';

export function ShareLink({
  path,
  siteUrl,
  label,
  copiedLabel,
  className = 'mini-btn',
}: {
  path: string;
  siteUrl: string;
  label: string;
  copiedLabel: string;
  className?: string;
}) {
  const [origin, setOrigin] = useState(siteUrl);

  useEffect(() => {
    if (!siteUrl && typeof window !== 'undefined') setOrigin(window.location.origin);
  }, [siteUrl]);

  const url = `${origin}${path}`;

  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, minWidth: 0, maxWidth: '100%' }}>
      <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} dir="ltr">
        {url || path}
      </span>
      <CopyButton value={url} label={label} copiedLabel={copiedLabel} className={className} />
    </span>
  );
}
