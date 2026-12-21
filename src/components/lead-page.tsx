'use client';

import { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, MessageCircle, PenLine, Sparkles } from 'lucide-react';
import type { Locale, Messages } from '@/lib/i18n';
import { initials } from '@/lib/format';
import { LeadForm } from './lead-form';
import { IdeaWizard } from './idea-wizard';

export function LeadPage({
  code,
  partnerName,
  m,
  locale,
  adminName,
}: {
  code: string;
  partnerName: string;
  m: Messages;
  locale: Locale;
  /** Set when the link belongs to an admin: the page turns gold for that client. */
  adminName?: string | null;
}) {
  const gold = Boolean(adminName);
  const [mode, setMode] = useState<'choose' | 'explain' | 'direct'>('choose');

  // A refresh in the middle of the wizard drops the visitor back into it, not to
  // the first screen, because the answers are still saved.
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem('archai-idea-draft');
      if (!raw) return;
      const draft = JSON.parse(raw) as { step?: number; track?: string | null };
      if (draft && (draft.step || draft.track)) setMode('explain');
    } catch {
      /* ignore a broken draft */
    }
  }, []);
  const Back = locale === 'ar' ? ArrowRight : ArrowLeft;

  return (
    <div className={`lead-shell${gold ? ' lead-gold' : ''}`}>
      <div className="lead-hero">
        <span className="referrer">
          <span className="avatar">{initials(partnerName)}</span>
          <span className="muted">{gold ? m.adminLead.via : m.lead.referrer}</span>
          <b>{partnerName}</b>
          {gold ? <span className="gold-tag">{m.adminLead.vip}</span> : null}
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
          {mode === 'direct' ? (
            <div className="auth-head">
              <h2 style={{ fontSize: 22 }}>{m.leadPage.directTitle}</h2>
              <p>{m.leadPage.directSub}</p>
            </div>
          ) : null}
          {mode === 'explain' ? (
            <IdeaWizard code={code} partnerName={partnerName} m={m} locale={locale} />
          ) : (
            <LeadForm code={code} partnerName={partnerName} m={m} locale={locale} mode={mode} />
          )}
        </div>
      )}
    </div>
  );
}
