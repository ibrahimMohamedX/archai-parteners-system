'use client';

import { useRouter } from 'next/navigation';
import { Monitor, Moon, Sun } from 'lucide-react';
import type { Theme } from '@/lib/theme';
import type { Locale } from '@/lib/i18n';

function setCookie(name: string, value: string) {
  document.cookie = `${name}=${value};path=/;max-age=31536000;samesite=lax`;
}

export function ThemeToggle({ current, labels }: { current: Theme; labels: Record<Theme, string> }) {
  const router = useRouter();
  const options: { value: Theme; icon: typeof Sun }[] = [
    { value: 'light', icon: Sun },
    { value: 'dark', icon: Moon },
    { value: 'system', icon: Monitor },
  ];

  return (
    <div className="seg" role="group" aria-label="theme">
      {options.map(({ value, icon: Icon }) => (
        <button
          key={value}
          type="button"
          title={labels[value]}
          aria-label={labels[value]}
          aria-pressed={current === value}
          className={current === value ? 'on' : ''}
          onClick={() => {
            setCookie('theme', value);
            document.documentElement.dataset.theme = value;
            router.refresh();
          }}
        >
          <Icon size={14} />
        </button>
      ))}
    </div>
  );
}

export function LangToggle({ current, labels }: { current: Locale; labels: { ar: string; en: string } }) {
  const router = useRouter();
  const options: Locale[] = ['ar', 'en'];

  return (
    <div className="seg" role="group" aria-label="language">
      {options.map((value) => (
        <button
          key={value}
          type="button"
          aria-pressed={current === value}
          className={current === value ? 'on' : ''}
          onClick={() => {
            setCookie('locale', value);
            router.refresh();
          }}
        >
          {labels[value]}
        </button>
      ))}
    </div>
  );
}
