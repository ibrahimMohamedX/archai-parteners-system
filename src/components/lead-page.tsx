'use client';

import { useState } from 'react';
import { ArrowLeft, ArrowRight, MessageCircle, PenLine, Sparkles } from 'lucide-react';
import type { Locale, Messages } from '@/lib/i18n';
import { initials } from '@/lib/format';
import { LeadForm } from './lead-form';

export function LeadPage({
  code,
  partnerName,
  m,
  locale,
}: {
  code: string;
  partnerName: string;
  m: Messages;
  locale: Locale;
}) {
  const [mode, setMode] = useState<'choose' | 'explain' | 'direct'>('choose');
  const Back = locale === 'ar' ? ArrowRight : ArrowLeft;

  return (
    <div className="lead-shell">
      <div className="lead-hero">
        <span className="referrer">
          <span className="avatar">{initials(partnerName)}</span>
          <span className="muted">{m.lead.referrer}</span>
          <b>{partnerName}</b>
        </span>
        <span className="eyebrow">{m.leadPage.kicker}</span>
        <h1>{m.leadPage.title}</h1>
        <p className="lead-hero-sub">{m.leadPage.sub}</p>
        <ul className="chips">
          {m.leadPage.chips.map((chip) => (
            <li key={chip}>
              <Sparkles size={13} />
              {chip}
            </li>
          ))}
        </ul>
      </div>

      {mode === 'choose' ? (
        <>
          <div className="choice-grid">
            <button type="button" className="choice choice-primary" onClick={() => setMode('explain')}>
              <span className="choice-badge">{m.leadPage.optionExplainBadge}</span>
              <span className="choice-icon">
                <PenLine size={20} />
              </span>
              <span className="choice-title">{m.leadPage.optionExplain}</span>
              <span className="choice-body">{m.leadPage.optionExplainBody}</span>
              <span className="choice-cta">
                {m.leadPage.formTitle}
                <ArrowLeft size={16} className="rtl-flip" />
              </span>
            </button>

            <button type="button" className="choice" onClick={() => setMode('direct')}>
              <span className="choice-icon choice-icon-wa">
                <MessageCircle size={20} />
              </span>
              <span className="choice-title">{m.leadPage.optionDirect}</span>
              <span className="choice-body">{m.leadPage.optionDirectBody}</span>
              <span className="choice-cta muted">{m.leadPage.directCta}</span>
            </button>
          </div>

          <div className="why-card">
            <h2>{m.leadPage.whyTitle}</h2>
            <ul>
              <li>
                <span className="why-num">01</span>
                {m.leadPage.why1}
              </li>
              <li>
                <span className="why-num">02</span>
                {m.leadPage.why2}
              </li>
              <li>
                <span className="why-num">03</span>
                {m.leadPage.why3}
              </li>
            </ul>
          </div>
        </>
      ) : (
        <div className="lead-form-card">
          <button type="button" className="link-quiet back-link" onClick={() => setMode('choose')}>
            <Back size={14} />
            {m.leadPage.back}
          </button>
          <div className="auth-head">
            <h2 style={{ fontSize: 22 }}>{mode === 'direct' ? m.leadPage.directTitle : m.leadPage.formTitle}</h2>
            <p>{mode === 'direct' ? m.leadPage.directSub : m.leadPage.formSub}</p>
          </div>
          <LeadForm code={code} partnerName={partnerName} m={m} locale={locale} mode={mode} />
        </div>
      )}
    </div>
  );
}
