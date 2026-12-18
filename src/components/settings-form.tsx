'use client';

import { useActionState, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { saveSettingsAction, type SettingsState } from '@/app/actions/projects';
import type { Messages } from '@/lib/i18n';
import type { CommissionSettings, Plan } from '@/lib/commission';

export function SettingsForm({ m, settings }: { m: Messages; settings: CommissionSettings }) {
  const [state, action, pending] = useActionState(saveSettingsAction, null as SettingsState);
  const [plans, setPlans] = useState<Plan[]>(settings.plans);

  function patchPlan(index: number, patch: Partial<Plan>) {
    setPlans((rows) => rows.map((row, i) => (i === index ? { ...row, ...patch } : row)));
  }

  function addPlan() {
    setPlans((rows) => {
      const last = rows[rows.length - 1];
      const nextTarget = last ? last.target + Math.max(1, Math.round(last.target * 0.25)) : 5;
      const nextRate = last ? Math.min(100, last.rate + 1) : settings.base_rate;
      return [...rows, { target: nextTarget, rate: nextRate }];
    });
  }

  function removePlan(index: number) {
    setPlans((rows) => (rows.length > 1 ? rows.filter((_, i) => i !== index) : rows));
  }

  return (
    <form action={action} className="panel" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <input type="hidden" name="plans" value={JSON.stringify(plans)} />

      <div className="grid-2">
        <div className="field">
          <label htmlFor="s-welcome-deals">{m.projects.welcomeDeals}</label>
          <input
            id="s-welcome-deals"
            name="welcome_deals"
            className="input"
            inputMode="numeric"
            dir="ltr"
            defaultValue={String(settings.welcome_deals)}
          />
        </div>
        <div className="field">
          <label htmlFor="s-welcome-rate">{m.projects.welcomeRate}</label>
          <input
            id="s-welcome-rate"
            name="welcome_rate"
            className="input"
            inputMode="decimal"
            dir="ltr"
            defaultValue={String(settings.welcome_rate)}
          />
        </div>
        <div className="field">
          <label htmlFor="s-base-rate">{m.projects.baseRate}</label>
          <input
            id="s-base-rate"
            name="base_rate"
            className="input"
            inputMode="decimal"
            dir="ltr"
            defaultValue={String(settings.base_rate)}
          />
        </div>
        <div className="field">
          <label htmlFor="s-currency">{m.projects.currency}</label>
          <input id="s-currency" name="currency" className="input" dir="ltr" defaultValue={settings.currency} maxLength={6} />
        </div>
        <div className="field">
          <label htmlFor="s-inactivity">{m.projects.inactivityMonths}</label>
          <input
            id="s-inactivity"
            name="inactivity_months"
            className="input"
            inputMode="numeric"
            dir="ltr"
            defaultValue={String(settings.inactivity_months)}
          />
          <span className="form-note">{m.projects.inactivityHint}</span>
        </div>
      </div>

      <div className="field">
        <label>{m.projects.plansTitle}</label>
        <span className="form-note" style={{ marginTop: -4 }}>{m.projects.plansSub}</span>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 8 }}>
          {plans.map((plan, index) => (
            <div key={index} style={{ display: 'flex', alignItems: 'flex-end', gap: 8 }}>
              <div className="field" style={{ flex: 1 }}>
                <label htmlFor={`plan-target-${index}`} style={{ fontSize: 12 }}>{m.projects.planTarget}</label>
                <input
                  id={`plan-target-${index}`}
                  className="input"
                  inputMode="numeric"
                  dir="ltr"
                  value={String(plan.target)}
                  onChange={(event) => patchPlan(index, { target: Number(event.target.value.replace(/[^\d]/g, '')) || 0 })}
                />
              </div>
              <div className="field" style={{ flex: 1 }}>
                <label htmlFor={`plan-rate-${index}`} style={{ fontSize: 12 }}>{m.projects.planRate}</label>
                <input
                  id={`plan-rate-${index}`}
                  className="input"
                  inputMode="decimal"
                  dir="ltr"
                  value={String(plan.rate)}
                  onChange={(event) => patchPlan(index, { rate: Number(event.target.value.replace(/[^\d.]/g, '')) || 0 })}
                />
              </div>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => removePlan(index)}
                disabled={plans.length === 1}
                aria-label={m.projects.removePlan}
                title={m.projects.removePlan}
                style={{ marginBottom: 2 }}
              >
                <Trash2 size={15} />
              </button>
            </div>
          ))}
        </div>
        <button type="button" className="btn btn-ghost btn-sm" onClick={addPlan} style={{ alignSelf: 'flex-start', marginTop: 10 }}>
          <Plus size={15} />
          {m.projects.addPlan}
        </button>
        <span className="form-note" style={{ marginTop: 10 }}>{m.projects.monthlyNote}</span>
      </div>

      {state?.error ? <div className="form-error">{state.error}</div> : null}
      {state?.ok ? <div className="form-ok">{m.projects.settingsSaved}</div> : null}
      <button className="btn btn-primary btn-sm" disabled={pending} style={{ alignSelf: 'flex-start' }}>
        {pending ? m.dash.saving : m.projects.saveSettings}
      </button>
    </form>
  );
}
