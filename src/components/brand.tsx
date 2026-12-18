export function Brand({ sub }: { sub: string }) {
  return (
    <span className="brand">
      <span className="brand-mark" aria-hidden>
        A
      </span>
      <span className="brand-text">
        <b>ARCHAI</b>
        <small>{sub}</small>
      </span>
    </span>
  );
}

import { ArrowLeft, ArrowRight } from 'lucide-react';
import type { Locale } from '@/lib/i18n';

export function Forward({ locale, size = 17 }: { locale: Locale; size?: number }) {
  return locale === 'ar' ? <ArrowLeft size={size} /> : <ArrowRight size={size} />;
}
