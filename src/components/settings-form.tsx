'use client';

import { useActionState, useState } from 'react';
import { saveSettingsAction, type SettingsState } from '@/app/actions/projects';
import type { Messages } from '@/lib/i18n';
import type { CommissionSettings, TargetType } from '@/lib/commission';

export function SettingsForm({ m, settings }: { m: Messages; settings: CommissionSettings }) {
  const [state, action, pending] = useActionState(saveSettingsAction, null as SettingsState);
  const [targetType, setTargetType] = useState<TargetType>(settings.target_type);

  return (
    <form action={action} className="panel" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div className="grid-2">
        <div className="field">
          <label htmlFor="s-first-deals">{m.projects.firstDeals}</label>
          <input id="s-first-deals" name="first_deals" className="input" inputMode="numeric" dir="ltr" defaultValue={String(settings.first_deals)} />
        </div>
        <div className="field">
          <label htmlFor="s-first-rate">{m.projects.firstRate}</label>
          <input id="s-first-rate" name="first_rate" className="input" inputMode="decimal" dir="ltr" defaultValue={String(settings.first_rate)} />
        </div>
        <div className="field">
          <label htmlFor="s-base-rate">{m.projects.baseRate}</label>
          <input id="s-base-rate" name="base_rate" className="input" inputMode="decimal" dir="ltr" defaultValue={String(settings.base_rate)} />
        </div>
        <div className="field">
          <label htmlFor="s-currency">{m.projects.currency}</label>
          <input id="s-currency" name="currency" className="input" dir="ltr" defaultValue={settings.currency} maxLength={6} />
        </div>
      </div>

      <div className="field">
        <label htmlFor="s-target-type">{m.projects.targetType}</label>
        <select
          id="s-target-type"
          name="target_type"
          className="select"
          value={targetType}
          onChange={(event) => setTargetType(event.target.value as TargetType)}
        >
          <option value="amount">{m.projects.targetAmount}</option>
          <option value="deals">{m.projects.targetDeals}</option>
        </select>
        <span className="form-note">{targetType === 'amount' ? m.projects.hintAmount : m.projects.hintDeals}</span>
      </div>

      <div className="grid-2">
        <div className="field">
          <label htmlFor="s-target-amount">{m.projects.targetAmount}</label>
          <input
            id="s-target-amount"
            name="target_amount"
            className="input"
            inputMode="decimal"
            dir="ltr"
            defaultValue={settings.target_amount === null ? '' : String(settings.target_amount)}
          />
        </div>
        <div className="field">
          <label htmlFor="s-target-deals">{m.projects.targetDeals}</label>
          <input
            id="s-target-deals"
            name="target_deals"
            className="input"
            inputMode="numeric"
            dir="ltr"
            defaultValue={settings.target_deals === null ? '' : String(settings.target_deals)}
          />
        </div>
        <div className="field">
          <label htmlFor="s-after">{m.projects.rateAfterTarget}</label>
          <input
            id="s-after"
            name="rate_after_target"
            className="input"
            inputMode="decimal"
            dir="ltr"
            defaultValue={settings.rate_after_target === null ? '' : String(settings.rate_after_target)}
          />
        </div>
      </div>

      {state?.error ? <div className="form-error">{state.error}</div> : null}
      {state?.ok ? <div className="form-ok">{m.projects.settingsSaved}</div> : null}
      <button className="btn btn-primary btn-sm" disabled={pending} style={{ alignSelf: 'flex-start' }}>
        {pending ? m.dash.saving : m.projects.saveSettings}
      </button>
    </form>
  );
}
