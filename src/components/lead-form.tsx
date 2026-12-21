'use client';

import { useActionState, useEffect, useRef, useState } from 'react';
import { ArrowRight, CheckCircle2, MessageCircle, ShieldCheck } from 'lucide-react';
import { createLeadAction, type LeadFormState } from '@/app/actions/leads';
import { fill, type Locale, type Messages } from '@/lib/i18n';

export function LeadForm({
  code,
  partnerName,
  m,
  locale,
  mode = 'explain',
}: {
  code: string;
  partnerName: string;
  m: Messages;
  locale: Locale;
  mode?: 'explain' | 'direct';
}) {
  const [state, action, pending] = useActionState(createLeadAction, null as LeadFormState);
  const [localError, setLocalError] = useState<string | null>(null);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (!state?.waUrl) return;
    const timer = setTimeout(() => {
      window.location.href = state.waUrl as string;
    }, 1200);
    return () => clearTimeout(timer);
  }, [state?.waUrl]);

  if (state?.waUrl) {
    return (
      <div className="success-panel">
        <div className="success-icon">
          <CheckCircle2 size={26} />
        </div>
        <div>
          <h2 style={{ fontSize: 22 }}>{m.lead.successTitle}</h2>
          <p className="muted" style={{ marginTop: 6, fontSize: 14 }}>
            {fill(m.lead.successBody, { partner: state.partnerName || partnerName })}
          </p>
        </div>
        <a className="btn wa-btn btn-full" href={state.waUrl} target="_blank" rel="noopener">
          <MessageCircle size={18} />
          {m.lead.openWhatsApp}
        </a>
        <p className="form-note">{m.lead.whatsappFallback}</p>
      </div>
    );
  }

  return (
    <form
      action={action}
      className="lead-form"
      ref={formRef}
      noValidate
      onSubmit={(event) => {
        const data = new FormData(event.currentTarget);
        const name = String(data.get('name') || '').trim();
        const phone = String(data.get('phone') || '').trim();
        // Our own Arabic message beats the browser's English bubble.
        if (name.length < 2) {
          event.preventDefault();
          setLocalError(m.lead.errName);
          return;
        }
        if (phone.replace(/\D/g, '').length < 8) {
          event.preventDefault();
          setLocalError(m.lead.errPhone);
          return;
        }
        setLocalError(null);
      }}
    >
      <input type="hidden" name="code" value={code} />
      <input type="hidden" name="mode" value={mode} />
      {/* Bots fill this; people never see it. */}
      <div aria-hidden="true" style={{ position: 'absolute', left: '-9999px', top: 'auto', width: 1, height: 1, overflow: 'hidden' }}>
        <label htmlFor="lead-website">Website</label>
        <input id="lead-website" name="website" type="text" tabIndex={-1} autoComplete="off" />
      </div>
      <div className="row">
        <div className="field">
          <label htmlFor="lead-name">{m.lead.name}</label>
          <input id="lead-name" name="name" className="input" placeholder={m.lead.namePlaceholder} defaultValue={state?.values?.name || ''} minLength={2} maxLength={80} autoComplete="name" />
        </div>
        <div className="field">
          <label htmlFor="lead-phone">{m.lead.phone}</label>
          <input id="lead-phone" name="phone" className="input" placeholder={m.lead.phonePlaceholder} defaultValue={state?.values?.phone || ''} inputMode="tel" minLength={8} maxLength={20} autoComplete="tel" />
        </div>
      </div>
      {mode === 'explain' ? (
        <div className="field">
          <label htmlFor="lead-desc">
            {m.lead.description} <span className="optional">{m.common.optional}</span>
          </label>
          <textarea id="lead-desc" name="description" className="textarea" placeholder={m.lead.descriptionPlaceholder} defaultValue={state?.values?.description || ''} rows={3} maxLength={600} />
        </div>
      ) : (
        <p className="form-note">{m.leadPage.directNote}</p>
      )}
      {localError || state?.error ? <div className="form-error">{localError || state?.error}</div> : null}
      <button className="btn btn-primary btn-full" disabled={pending}>
        {pending ? m.lead.submitting : m.lead.submit}
        {pending ? null : <ArrowRight size={17} className="rtl-flip" />}
      </button>
      <p className="privacy">
        <ShieldCheck size={14} />
        {m.lead.privacy}
      </p>
      <span className="sr-only">{locale}</span>
    </form>
  );
}
