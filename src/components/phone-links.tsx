import { MessageCircle, Phone } from 'lucide-react';
import type { Messages } from '@/lib/i18n';
import { toEgyptMobile } from '@/lib/phone';

/**
 * A phone number on the admin side: tapping the number itself opens the WhatsApp
 * chat for it, and the small icon beside it places a call. Both links come from
 * the same normaliser, so neither can point at a number WhatsApp cannot open.
 */
export function PhoneLinks({
  phone,
  m,
  numberClassName = 'phone-number',
  showWhatsAppIcon = false,
}: {
  phone: string | null | undefined;
  m: Messages;
  numberClassName?: string;
  showWhatsAppIcon?: boolean;
}) {
  const mobile = toEgyptMobile(phone);
  const shown = String(phone ?? '').trim();

  if (!mobile.ok) {
    return (
      <span className="phone-links" title={m.apply.phoneNeedsFix}>
        <span className={`${numberClassName} phone-number-bad`} dir="ltr">
          {shown || '—'}
        </span>
        <span className="faint phone-bad-note">{m.apply.phoneInvalidShort}</span>
      </span>
    );
  }

  return (
    <span className="phone-links">
      <a
        className={`${numberClassName} phone-wa`}
        href={`https://wa.me/${mobile.international}`}
        target="_blank"
        rel="noopener noreferrer"
        dir="ltr"
        title={m.apply.openWhatsAppNumber}
        aria-label={`${m.apply.openWhatsAppNumber} ${shown}`}
      >
        {showWhatsAppIcon ? <MessageCircle size={14} /> : null}
        {shown}
      </a>
      <a
        className="icon-btn phone-call"
        href={`tel:+${mobile.international}`}
        title={m.dash.call}
        aria-label={`${m.dash.call} ${shown}`}
      >
        <Phone size={14} />
      </a>
    </span>
  );
}
