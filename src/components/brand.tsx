import { ArrowLeft, ArrowRight } from 'lucide-react';
import type { Locale } from '@/lib/i18n';

export function Brand({ sub }: { sub: string }) {
  return (
    <span className="brand">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/archai-logo.png" alt="Archai" className="brand-logo" width={40} height={40} />
      <span className="brand-text">
        <b>ARCHAI</b>
        <small>{sub}</small>
      </span>
    </span>
  );
}

export function Forward({ locale, size = 17 }: { locale: Locale; size?: number }) {
  return locale === 'ar' ? <ArrowLeft size={size} /> : <ArrowRight size={size} />;
}
