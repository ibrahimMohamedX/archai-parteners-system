'use client';

import { useActionState, useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, CheckCircle2, Cpu, LayoutDashboard, MessageCircle } from 'lucide-react';
import { createLeadAction, type LeadFormState } from '@/app/actions/leads';
import { fill, type Locale, type Messages } from '@/lib/i18n';

type Track = 'embedded' | 'software';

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

const STORE_KEY = 'archai-idea-draft';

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
  const [track, setTrack] = useState<Track | null>(null);
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<Answers>(EMPTY);
  const [restored, setRestored] = useState(false);
  const w = m.wizard;
  const total = 9;
  const Next = locale === 'ar' ? ArrowLeft : ArrowRight;
  const Back = locale === 'ar' ? ArrowRight : ArrowLeft;

  // A refresh mid-wizard must not throw the answers away.
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORE_KEY);
      if (raw) {
        const saved = JSON.parse(raw) as { track?: Track | null; step?: number; answers?: Answers };
        if (saved.track) setTrack(saved.track);
        if (typeof saved.step === 'number' && saved.step > 0 && saved.step < 8) setStep(saved.step);
        if (saved.answers) setAnswers({ ...EMPTY, ...saved.answers });
      }
    } catch {
      /* a broken draft is not worth an error */
    }
    setRestored(true);
  }, []);

  useEffect(() => {
    if (!restored) return;
    try {
      window.localStorage.setItem(STORE_KEY, JSON.stringify({ track, step, answers }));
    } catch {
      /* private mode: the draft just will not persist */
    }
  }, [track, step, answers, restored]);

  useEffect(() => {
    if (!state?.waUrl) return;
    try {
      window.localStorage.removeItem(STORE_KEY);
    } catch {
      /* ignore */
    }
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

  // Step 1 picks the path; every later question comes from that path's own copy.
  const t = track === 'software' ? w.software : w.embedded;

  const [emailError, setEmailError] = useState<string | null>(null);

  const canNext = () => {
    if (step === 0) return Boolean(track);
    if (step === 1) return Boolean(answers.idea_type);
    if (step === 2) return Boolean(answers.audience);
    if (step === 3) return answers.description.trim().length > 2;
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

  const goBack = () => {
    if (step === 0) return;
    if (step === 1) {
      setTrack(null);
      setStep(0);
      setAnswers(EMPTY);
      return;
    }
    setStep((s) => Math.max(0, s - 1));
  };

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
            <h2 className="wiz-q">{w.forkQ}</h2>
            <p className="wiz-hint">{w.forkHint}</p>
            <div className="wiz-fork">
              <button
                type="button"
                className={`wiz-fork-card ${track === 'embedded' ? 'wiz-option-on' : ''}`}
                onClick={() => setTrack('embedded')}
              >
                <Cpu size={22} />
                <b>{w.forkEmbedded}</b>
                <span>{w.forkEmbeddedBody}</span>
              </button>
              <button
                type="button"
                className={`wiz-fork-card ${track === 'software' ? 'wiz-option-on' : ''}`}
                onClick={() => setTrack('software')}
              >
                <LayoutDashboard size={22} />
                <b>{w.forkSoftware}</b>
                <span>{w.forkSoftwareBody}</span>
              </button>
            </div>
          </>
        ) : null}

        {step === 1 ? (
          <>
            <h2 className="wiz-q">{t.typeQ}</h2>
            <p className="wiz-hint">{t.typeHint}</p>
            {choices(t.typeOptions, 'idea_type')}
          </>
        ) : null}

        {step === 2 ? (
          <>
            <h2 className="wiz-q">{t.audienceQ}</h2>
            <p className="wiz-hint">{t.audienceHint}</p>
            {choices(t.audienceOptions, 'audience')}
          </>
        ) : null}

        {step === 3 ? (
          <>
            <h2 className="wiz-q">{t.problemQ}</h2>
            <p className="wiz-hint">{t.problemHint}</p>
            <textarea
              className="textarea wiz-text"
              rows={5}
              maxLength={600}
              placeholder={t.problemPlaceholder}
              value={answers.description}
              onChange={(event) => setAnswers((prev) => ({ ...prev, description: event.target.value }))}
            />
            <span className="wiz-counter" dir="ltr">
              {answers.description.length} / 600
            </span>
          </>
        ) : null}

        {step === 4 ? (
          <>
            <h2 className="wiz-q">{t.goalsQ}</h2>
            <p className="wiz-hint">{t.goalsHint}</p>
            {choices(t.goalsOptions, 'idea_type', true)}
          </>
        ) : null}

        {step === 5 ? (
          <>
            <h2 className="wiz-q">{t.referenceQ}</h2>
            <p className="wiz-hint">{t.referenceHint}</p>
            <input
              className="input"
              dir="ltr"
              inputMode="url"
              maxLength={300}
              placeholder={t.referencePlaceholder}
              value={answers.reference_url}
              onChange={(event) => setAnswers((prev) => ({ ...prev, reference_url: event.target.value }))}
            />
          </>
        ) : null}

        {step === 6 ? (
          <>
            <h2 className="wiz-q">{t.shapeQ}</h2>
            <p className="wiz-hint">{t.shapeHint}</p>
            {choices(t.shapeOptions, 'shape')}
          </>
        ) : null}

        {step === 7 ? (
          <>
            <h2 className="wiz-q">{t.budgetQ}</h2>
            <p className="wiz-hint">{t.budgetHint}</p>
            {choices(t.budgetOptions, 'budget')}
          </>
        ) : null}

        {step === 8 ? (
          <>
            <h2 className="wiz-q">{w.contactQ}</h2>
            <p className="wiz-hint">{w.contactHint}</p>
            <form action={action} className="wiz-form">
              <input type="hidden" name="code" value={code} />
              <input type="hidden" name="mode" value="explain" />
              <input type="hidden" name="track" value={track || ''} />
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
                <input
                  id="lead-email"
                  name="email"
                  className="input"
                  dir="ltr"
                  inputMode="email"
                  maxLength={160}
                  placeholder="example@email.com"
                  autoComplete="email"
                  aria-invalid={emailError ? true : undefined}
                  onChange={(event) => setEmailError(event.target.value.trim() && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(event.target.value.trim()) ? m.common.errEmail : null)}
                />
                {emailError ? <div className="form-error">{emailError}</div> : null}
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

      {step < 8 ? (
        <div className="wiz-actions">
          {step > 0 ? (
            <button type="button" className="btn btn-ghost btn-sm" onClick={goBack}>
              <Back size={15} className="rtl-flip" />
              {w.back}
            </button>
          ) : (
            <span />
          )}
          <button type="button" className="btn btn-primary btn-sm" disabled={!canNext()} onClick={() => setStep((s) => s + 1)}>
            {step === 5 ? w.skip : w.next}
            <Next size={15} className="rtl-flip" />
          </button>
        </div>
      ) : null}
    </div>
  );
}
