'use client';

import { useActionState, useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, CheckCircle2, MessageCircle } from 'lucide-react';
import { createLeadAction, type LeadFormState } from '@/app/actions/leads';
import { fill, type Locale, type Messages } from '@/lib/i18n';

type Answers = {
  idea_type: string;
  audience: string;
  description: string;
  goals: string[];
  reference_url: string;
  shape: string;
  budget: string;
};

const EMPTY: Answers = {
  idea_type: '',
  audience: '',
  description: '',
  goals: [],
  reference_url: '',
  shape: '',
  budget: '',
};

export function IdeaWizard({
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
  const [state, action, pending] = useActionState(createLeadAction, null as LeadFormState);
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<Answers>(EMPTY);
  const w = m.wizard;
  const total = 8;
  const Next = locale === 'ar' ? ArrowLeft : ArrowRight;
  const Back = locale === 'ar' ? ArrowRight : ArrowLeft;

  useEffect(() => {
    if (!state?.waUrl) return;
    const timer = setTimeout(() => {
      window.location.href = state.waUrl as string;
    }, 1400);
    return () => clearTimeout(timer);
  }, [state?.waUrl]);

  if (state?.waUrl) {
    return (
      <div className="success-panel">
        <div className="success-icon">
          <CheckCircle2 size={26} />
        </div>
        <div>
          <h2 style={{ fontSize: 22 }}>{w.doneTitle}</h2>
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

  const canNext = () => {
    if (step === 0) return Boolean(answers.idea_type);
    if (step === 1) return Boolean(answers.audience);
    if (step === 2) return answers.description.trim().length > 2;
    return true;
  };

  const pick = (field: 'idea_type' | 'audience' | 'shape' | 'budget', value: string) => {
    setAnswers((prev) => ({ ...prev, [field]: prev[field] === value ? '' : value }));
  };

  const toggleGoal = (goal: string) => {
    setAnswers((prev) => ({
      ...prev,
      goals: prev.goals.includes(goal) ? prev.goals.filter((g) => g !== goal) : [...prev.goals, goal],
    }));
  };

  const choices = (options: string[], field: 'idea_type' | 'audience' | 'shape' | 'budget', multi = false) => (
    <div className="wiz-options">
      {options.map((option) => {
        const active = multi ? answers.goals.includes(option) : answers[field] === option;
        return (
          <button
            key={option}
            type="button"
            className={`wiz-option ${active ? 'wiz-option-on' : ''}`}
            onClick={() => (multi ? toggleGoal(option) : pick(field, option))}
          >
            <span className="wiz-option-label">{option}</span>
            {active ? <Check size={16} /> : null}
          </button>
        );
      })}
    </div>
  );

  return (
    <div className="wiz">
      <div className="wiz-top">
        <span className="wiz-count">{fill(w.progress, { n: String(step + 1), total: String(total) })}</span>
        <div className="wiz-bar">
          <span style={{ width: `${((step + 1) / total) * 100}%` }} />
        </div>
      </div>

      <div className="wiz-body">
        {step === 0 ? (
          <>
            <h2 className="wiz-q">{w.typeQ}</h2>
            <p className="wiz-hint">{w.typeHint}</p>
            {choices(w.typeOptions, 'idea_type')}
          </>
        ) : null}

        {step === 1 ? (
          <>
            <h2 className="wiz-q">{w.audienceQ}</h2>
            <p className="wiz-hint">{w.audienceHint}</p>
            {choices(w.audienceOptions, 'audience')}
          </>
        ) : null}

        {step === 2 ? (
          <>
            <h2 className="wiz-q">{w.problemQ}</h2>
            <p className="wiz-hint">{w.problemHint}</p>
            <textarea
              className="textarea wiz-text"
              rows={5}
              maxLength={600}
              placeholder={w.problemPlaceholder}
              value={answers.description}
              onChange={(event) => setAnswers((prev) => ({ ...prev, description: event.target.value }))}
            />
          </>
        ) : null}

        {step === 3 ? (
          <>
            <h2 className="wiz-q">{w.goalsQ}</h2>
            <p className="wiz-hint">{w.goalsHint}</p>
            {choices(w.goalsOptions, 'idea_type', true)}
          </>
        ) : null}

        {step === 4 ? (
          <>
            <h2 className="wiz-q">{w.referenceQ}</h2>
            <p className="wiz-hint">{w.referenceHint}</p>
            <input
              className="input"
              dir="ltr"
              inputMode="url"
              maxLength={300}
              placeholder={w.referencePlaceholder}
              value={answers.reference_url}
              onChange={(event) => setAnswers((prev) => ({ ...prev, reference_url: event.target.value }))}
            />
          </>
        ) : null}

        {step === 5 ? (
          <>
            <h2 className="wiz-q">{w.shapeQ}</h2>
            <p className="wiz-hint">{w.shapeHint}</p>
            {choices(w.shapeOptions, 'shape')}
          </>
        ) : null}

        {step === 6 ? (
          <>
            <h2 className="wiz-q">{w.budgetQ}</h2>
            <p className="wiz-hint">{w.budgetHint}</p>
            {choices(w.budgetOptions, 'budget')}
          </>
        ) : null}

        {step === 7 ? (
          <>
            <h2 className="wiz-q">{w.contactQ}</h2>
            <p className="wiz-hint">{w.contactHint}</p>
            <form action={action} className="wiz-form">
              <input type="hidden" name="code" value={code} />
              <input type="hidden" name="mode" value="explain" />
              <input type="hidden" name="idea_type" value={answers.idea_type} />
              <input type="hidden" name="audience" value={answers.audience} />
              <input type="hidden" name="description" value={answers.description} />
              <input type="hidden" name="goals" value={answers.goals.join(' · ')} />
              <input type="hidden" name="reference_url" value={answers.reference_url} />
              <input type="hidden" name="shape" value={answers.shape} />
              <input type="hidden" name="budget" value={answers.budget} />
              <div className="field">
                <label htmlFor="lead-name">{m.lead.name}</label>
                <input id="lead-name" name="name" className="input" placeholder={m.lead.namePlaceholder} required minLength={2} maxLength={80} autoComplete="name" />
              </div>
              <div className="field">
                <label htmlFor="lead-phone">{m.lead.phone}</label>
                <input id="lead-phone" name="phone" className="input" placeholder={m.lead.phonePlaceholder} required inputMode="tel" minLength={8} maxLength={20} autoComplete="tel" />
              </div>
              <div className="field">
                <label htmlFor="lead-email">
                  {locale === 'en' ? 'Email' : 'الإيميل'} <span className="optional">{m.common.optional}</span>
                </label>
                <input id="lead-email" name="email" className="input" dir="ltr" inputMode="email" maxLength={160} placeholder="example@email.com" autoComplete="email" />
              </div>
              <p className="form-note">{w.privacy}</p>
              {state?.error ? <div className="form-error">{state.error}</div> : null}
              <button className="btn btn-primary btn-full" disabled={pending}>
                {pending ? m.lead.submitting : m.lead.submit}
                {pending ? null : <Next size={17} className="rtl-flip" />}
              </button>
            </form>
          </>
        ) : null}
      </div>

      {step < 7 ? (
        <div className="wiz-actions">
          {step > 0 ? (
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setStep((s) => Math.max(0, s - 1))}>
              <Back size={15} className="rtl-flip" />
              {w.back}
            </button>
          ) : (
            <span />
          )}
          <button type="button" className="btn btn-primary btn-sm" disabled={!canNext()} onClick={() => setStep((s) => s + 1)}>
            {step === 4 || step === 6 ? w.skip : w.next}
            <Next size={15} className="rtl-flip" />
          </button>
        </div>
      ) : null}
    </div>
  );
}
