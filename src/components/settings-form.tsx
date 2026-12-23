'use client';

import { useActionState, useRef, useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Plus, Trash2 } from 'lucide-react';
import { saveSettingsAction, type SettingsState } from '@/app/actions/projects';
import type { Messages } from '@/lib/i18n';
import type { CommissionSettings, Plan } from '@/lib/commission';
import {
  APPROVAL_SAMPLE,
  APPROVAL_VARS,
  DEFAULT_ADMIN_TEMPLATES,
  DEFAULT_APPROVAL_MESSAGE,
  DEFAULT_TEMPLATES,
  DEFAULT_VIP_LABEL,
  TEMPLATE_VARS,
  renderApprovalMessage,
} from '@/lib/whatsapp';

const APPROVAL_VAR_LABEL: Record<string, string> = {
  name: 'approvalVarName',
  email: 'approvalVarEmail',
  password: 'approvalVarPassword',
  link: 'approvalVarLink',
};

const VAR_LABEL: Record<string, string> = {
  partner: 'varPartner',
  partnerPhone: 'varPartnerPhone',
  code: 'varCode',
  leadName: 'varLeadName',
  leadPhone: 'varLeadPhone',
  project: 'varProject',
  directLine: 'varDirect',
};

export function SettingsForm({ m, settings }: { m: Messages; settings: CommissionSettings }) {
  const [state, action, pending] = useActionState(saveSettingsAction, null as SettingsState);
  const router = useRouter();
  useEffect(() => {
    if (state?.ok) router.refresh();
  }, [state, router]);

  const [plans, setPlans] = useState<Plan[]>(settings.plans);
  const [templates, setTemplates] = useState({
    ar: settings.message_templates?.ar || DEFAULT_TEMPLATES.ar,
    en: settings.message_templates?.en || DEFAULT_TEMPLATES.en,
  });
  const [adminTemplates, setAdminTemplates] = useState({
    ar: settings.admin_message_templates?.ar || DEFAULT_ADMIN_TEMPLATES.ar,
    en: settings.admin_message_templates?.en || DEFAULT_ADMIN_TEMPLATES.en,
  });
  const [approval, setApproval] = useState(settings.approval_message || DEFAULT_APPROVAL_MESSAGE);
  const approvalRef = useRef<HTMLTextAreaElement | null>(null);
  const [vip, setVip] = useState({
    ar: settings.vip_label?.ar || DEFAULT_VIP_LABEL.ar,
    en: settings.vip_label?.en || DEFAULT_VIP_LABEL.en,
  });
  const [activeLang, setActiveLang] = useState<'ar' | 'en'>('ar');
  const arRef = useRef<HTMLTextAreaElement | null>(null);
  const enRef = useRef<HTMLTextAreaElement | null>(null);

  function insertVar(token: string) {
    const el = activeLang === 'ar' ? arRef.current : enRef.current;
    const current = templates[activeLang];
    if (!el) {
      setTemplates((prev) => ({ ...prev, [activeLang]: `${current}${token}` }));
      return;
    }
    const start = el.selectionStart ?? current.length;
    const end = el.selectionEnd ?? current.length;
    const next = `${current.slice(0, start)}${token}${current.slice(end)}`;
    setTemplates((prev) => ({ ...prev, [activeLang]: next }));
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(start + token.length, start + token.length);
    });
  }

  const preview = templates[activeLang]
    .replace(/\{partner\}/g, 'سارة التست')
    .replace(/\{partnerPhone\}/g, '01099887766')
    .replace(/\{code\}/g, 'SARA-QW5S')
    .replace(/\{leadName\}/g, 'محمد أحمد')
    .replace(/\{leadPhone\}/g, '01055556666')
    .replace(/\{project\}/g, 'محتاج متجر إلكتروني')
    .replace(/\{directLine\}/g, 'عايز أتكلم على طول.');

  function insertApprovalVar(token: string) {
    const el = approvalRef.current;
    const current = approval;
    if (!el) {
      setApproval(`${current}${token}`);
      return;
    }
    const start = el.selectionStart ?? current.length;
    const end = el.selectionEnd ?? current.length;
    setApproval(`${current.slice(0, start)}${token}${current.slice(end)}`);
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(start + token.length, start + token.length);
    });
  }

  const approvalPreview = renderApprovalMessage(approval, APPROVAL_SAMPLE);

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
      <input type="hidden" name="message_template_ar" value={templates.ar} />
      <input type="hidden" name="message_template_en" value={templates.en} />
      <input type="hidden" name="admin_message_template_ar" value={adminTemplates.ar} />
      <input type="hidden" name="admin_message_template_en" value={adminTemplates.en} />
      <input type="hidden" name="approval_message" value={approval} />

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

      <div className="field">
        <label>{m.projects.templateTitle}</label>
        <span className="form-note" style={{ marginTop: -4 }}>{m.projects.templateSub}</span>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
          {TEMPLATE_VARS.filter((token) => token !== 'admin').map((token) => (
            <button
              key={token}
              type="button"
              className="pill pill-muted"
              style={{ cursor: 'pointer', border: '1px dashed var(--border)' }}
              onClick={() => insertVar(`{${token}}`)}
              title={`{${token}}`}
            >
              {m.projects[VAR_LABEL[token] as keyof typeof m.projects]}
            </button>
          ))}
        </div>
        <div className="grid-2" style={{ marginTop: 10 }}>
          <div className="field">
            <label htmlFor="tpl-ar">{m.projects.templateArLabel}</label>
            <textarea
              id="tpl-ar"
              ref={arRef}
              className="textarea"
              rows={5}
              dir="rtl"
              value={templates.ar}
              onFocus={() => setActiveLang('ar')}
              onChange={(event) => setTemplates((prev) => ({ ...prev, ar: event.target.value }))}
            />
          </div>
          <div className="field">
            <label htmlFor="tpl-en">{m.projects.templateEnLabel}</label>
            <textarea
              id="tpl-en"
              ref={enRef}
              className="textarea"
              rows={5}
              dir="ltr"
              value={templates.en}
              onFocus={() => setActiveLang('en')}
              onChange={(event) => setTemplates((prev) => ({ ...prev, en: event.target.value }))}
            />
          </div>
        </div>
        <div className="created-box" style={{ whiteSpace: 'pre-wrap', direction: activeLang === 'ar' ? 'rtl' : 'ltr', marginTop: 8 }}>
          <b style={{ display: 'block', marginBottom: 6 }}>{m.projects.templatePreview}</b>
          {preview}
        </div>
        <button
          type="button"
          className="btn btn-ghost btn-sm"
          style={{ alignSelf: 'flex-start', marginTop: 8 }}
          onClick={() => setTemplates({ ar: DEFAULT_TEMPLATES.ar, en: DEFAULT_TEMPLATES.en })}
        >
          {m.projects.templateReset}
        </button>
      </div>

      <div className="field">
        <label>{m.adminLead.templateTitle}</label>
        <span className="form-note" style={{ marginTop: -4 }}>{m.adminLead.templateSub}</span>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
          {(['admin', 'code', 'leadName', 'leadPhone', 'project', 'directLine'] as const).map((token) => (
            <button
              key={token}
              type="button"
              className="pill pill-muted"
              style={{ cursor: 'pointer', border: '1px dashed var(--border)' }}
              onClick={() => setAdminTemplates((prev) => ({ ...prev, ar: `${prev.ar}{${token}}`, en: `${prev.en}{${token}}` }))}
              title={`{${token}}`}
            >
              {`{${token}}`}
            </button>
          ))}
        </div>
        <div className="grid-2" style={{ marginTop: 10 }}>
          <div className="field">
            <label htmlFor="atpl-ar">{m.projects.templateArLabel}</label>
            <textarea
              id="atpl-ar"
              className="textarea"
              rows={5}
              dir="rtl"
              value={adminTemplates.ar}
              onChange={(event) => setAdminTemplates((prev) => ({ ...prev, ar: event.target.value }))}
            />
          </div>
          <div className="field">
            <label htmlFor="atpl-en">{m.projects.templateEnLabel}</label>
            <textarea
              id="atpl-en"
              className="textarea"
              rows={5}
              dir="ltr"
              value={adminTemplates.en}
              onChange={(event) => setAdminTemplates((prev) => ({ ...prev, en: event.target.value }))}
            />
          </div>
        </div>
        <div className="created-box" style={{ whiteSpace: 'pre-wrap', direction: 'rtl', marginTop: 8 }}>
          <b style={{ display: 'block', marginBottom: 6 }}>{m.projects.templatePreview}</b>
          {adminTemplates.ar
            .replace(/\{admin\}/g, 'إبراهيم محمد')
            .replace(/\{code\}/g, 'IBRAHIM-EPTQ')
            .replace(/\{leadName\}/g, 'محمد أحمد')
            .replace(/\{leadPhone\}/g, '01055556666')
            .replace(/\{project\}/g, 'محتاج متجر إلكتروني')}
        </div>
      </div>

      <div className="field">
        <label htmlFor="approval-msg">{m.projects.approvalTitle}</label>
        <span className="form-note" style={{ marginTop: -4 }}>{m.projects.approvalSub}</span>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
          {APPROVAL_VARS.map((token) => (
            <button
              key={token}
              type="button"
              className="pill pill-muted"
              style={{ cursor: 'pointer', border: '1px dashed var(--border)' }}
              onClick={() => insertApprovalVar(`{${token}}`)}
              title={`{${token}}`}
            >
              {`{${token}}`}
              {' · '}
              {m.projects[APPROVAL_VAR_LABEL[token] as keyof typeof m.projects]}
            </button>
          ))}
        </div>
        <div className="field" style={{ marginTop: 10 }}>
          <textarea
            id="approval-msg"
            ref={approvalRef}
            className="textarea"
            rows={12}
            dir="rtl"
            value={approval}
            onChange={(event) => setApproval(event.target.value)}
          />
          <span className="form-note">{m.projects.approvalEmptyNote}</span>
        </div>
        <div className="created-box" style={{ whiteSpace: 'pre-wrap', direction: 'rtl', marginTop: 8 }}>
          <b style={{ display: 'block', marginBottom: 6 }}>{m.projects.approvalPreview}</b>
          {approvalPreview}
        </div>
        <button
          type="button"
          className="btn btn-ghost btn-sm"
          style={{ alignSelf: 'flex-start', marginTop: 8 }}
          onClick={() => setApproval(DEFAULT_APPROVAL_MESSAGE)}
        >
          {m.projects.approvalReset}
        </button>
      </div>

      <div className="field">
        <label htmlFor="vip-ar">{m.adminLead.vipTitle}</label>
        <span className="form-note" style={{ marginTop: -4 }}>{m.adminLead.vipHint}</span>
        <div className="grid-2" style={{ marginTop: 8 }}>
          <div className="field">
            <label htmlFor="vip-ar">{m.projects.templateArLabel}</label>
            <input
              id="vip-ar"
              name="vip_label_ar"
              className="input"
              maxLength={24}
              value={vip.ar}
              onChange={(event) => setVip((prev) => ({ ...prev, ar: event.target.value }))}
            />
          </div>
          <div className="field">
            <label htmlFor="vip-en">{m.projects.templateEnLabel}</label>
            <input
              id="vip-en"
              name="vip_label_en"
              className="input"
              maxLength={24}
              dir="ltr"
              value={vip.en}
              onChange={(event) => setVip((prev) => ({ ...prev, en: event.target.value }))}
            />
          </div>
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
