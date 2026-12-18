'use client';

import { useState } from 'react';
import { Check, Copy } from 'lucide-react';

export function CopyButton({
  value,
  label,
  copiedLabel,
  className = 'mini-btn',
}: {
  value: string;
  label: string;
  copiedLabel: string;
  className?: string;
}) {
  const [done, setDone] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      const area = document.createElement('textarea');
      area.value = value;
      document.body.appendChild(area);
      area.select();
      document.execCommand('copy');
      area.remove();
    }
    setDone(true);
    setTimeout(() => setDone(false), 1800);
  }

  return (
    <button type="button" className={className} onClick={copy} aria-label={label} title={label}>
      {done ? <Check size={14} /> : <Copy size={14} />}
      {className.includes('with-text') ? <span>{done ? copiedLabel : label}</span> : null}
    </button>
  );
}
