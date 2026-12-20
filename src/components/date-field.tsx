'use client';

import { useRef, useState } from 'react';
import { Calendar } from 'lucide-react';
import type { Locale } from '@/lib/i18n';

/** ISO (yyyy-mm-dd) -> the day the user reads: 31/12/2026 in both Arabic and English here. */
function toDisplay(iso: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || '');
  return m ? `${m[3]}/${m[2]}/${m[1]}` : '';
}

/** Accepts 31/12/2026, 31-12-2026, 1/2/2026 or 2026-12-31 and returns ISO, or null when it is not a date. */
function toIso(text: string): string | null {
  const value = text.trim();
  if (!value) return '';
  const iso = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(value);
  if (iso) return build(Number(iso[1]), Number(iso[2]), Number(iso[3]));
  const parts = /^(\d{1,2})[/\-.](\d{1,2})[/\-.](\d{4})$/.exec(value);
  if (parts) return build(Number(parts[3]), Number(parts[2]), Number(parts[1]));
  return null;
}

function build(year: number, month: number, day: number): string | null {
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  const date = new Date(Date.UTC(year, month - 1, day));
  if (date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) return null;
  return `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

export function DateField({
  id,
  name,
  defaultValue,
  locale,
  label,
  width,
}: {
  id: string;
  name: string;
  defaultValue?: string;
  locale: Locale;
  label?: string;
  width?: number;
}) {
  const [iso, setIso] = useState(defaultValue || '');
  const [text, setText] = useState(toDisplay(defaultValue || ''));
  const [bad, setBad] = useState(false);
  const native = useRef<HTMLInputElement>(null);

  const placeholder = locale === 'ar' ? 'يوم/شهر/سنة' : 'dd/mm/yyyy';

  function commit(next: string) {
    setText(next);
    const parsed = toIso(next);
    if (parsed === null) {
      setBad(true);
      setIso('');
      return;
    }
    setBad(false);
    setIso(parsed);
  }

  function openPicker() {
    const input = native.current;
    if (!input) return;
    if (typeof input.showPicker === 'function') {
      try {
        input.showPicker();
        return;
      } catch {
        /* falls through to click() */
      }
    }
    input.click();
  }

  return (
    <div className="field" style={{ gap: 4 }}>
      {label ? <label htmlFor={id}>{label}</label> : null}
      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
        <input
          id={id}
          className="input"
          dir="ltr"
          inputMode="numeric"
          placeholder={placeholder}
          value={text}
          onChange={(event) => commit(event.target.value)}
          style={{ width: width || 140, textAlign: 'center' }}
          aria-invalid={bad || undefined}
        />
        <button type="button" className="btn btn-ghost btn-sm" onClick={openPicker} aria-label={label || name}>
          <Calendar size={14} />
        </button>
        <input
          ref={native}
          type="date"
          tabIndex={-1}
          aria-hidden="true"
          value={iso}
          onChange={(event) => {
            setIso(event.target.value);
            setText(toDisplay(event.target.value));
            setBad(false);
          }}
          style={{ position: 'absolute', opacity: 0, width: 1, height: 1, pointerEvents: 'none' }}
        />
      </div>
      <input type="hidden" name={name} value={iso} />
      {bad ? <span className="form-error" style={{ fontSize: 12 }}>{locale === 'ar' ? 'اكتب التاريخ كده: 31/12/2026' : 'Use dd/mm/yyyy, e.g. 31/12/2026'}</span> : null}
    </div>
  );
}
