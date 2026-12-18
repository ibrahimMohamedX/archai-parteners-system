import { requireAdmin } from '@/lib/auth';
import { getMessages } from '@/lib/i18n-server';
import { getSettings } from '@/lib/projects';
import { SettingsForm } from '@/components/settings-form';
import { rateSequencePreview } from '@/lib/commission';
import { formatNumber } from '@/lib/format';

export const dynamic = 'force-dynamic';

export default async function SettingsPage() {
  await requireAdmin();
  const { locale, m } = await getMessages();
  const settings = await getSettings();
  const preview = rateSequencePreview(settings, null, [], 6);

  return (
    <>
      <div className="page-head">
        <div>
          <span className="eyebrow">{m.projects.commissions}</span>
          <h1 style={{ marginTop: 8 }}>{m.projects.settingsTitle}</h1>
          <p>{m.projects.settingsSub}</p>
        </div>
      </div>
      <SettingsForm m={m} settings={settings} />

      <div className="partner-detail" style={{ marginTop: 16 }}>
        <section className="card" style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 10 }}>
          <h2 style={{ fontSize: 16 }}>{m.projects.howTitle}</h2>
          <p style={{ fontSize: 14, color: 'var(--muted)' }}>{m.projects.howLead}</p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, fontSize: 14 }}>
              <span className="muted">
                {m.projects.welcomeRow
                  .replace('{n}', formatNumber(settings.welcome_deals, locale))
                  .replace('{rate}', formatNumber(settings.welcome_rate, locale))}
              </span>
              <b dir="ltr">{formatNumber(settings.welcome_rate, locale)}%</b>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, fontSize: 14 }}>
              <span className="muted">{m.projects.baseRow}</span>
              <b dir="ltr">{formatNumber(settings.base_rate, locale)}%</b>
            </div>
            {settings.plans.map((plan) => (
              <div
                key={plan.target}
                style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, fontSize: 14 }}
              >
                <span className="muted">
                  {m.projects.planRow
                    .replace('{target}', formatNumber(plan.target, locale))
                    .replace('{rate}', formatNumber(plan.rate, locale))}
                </span>
                <b dir="ltr">{formatNumber(plan.rate, locale)}%</b>
              </div>
            ))}
          </div>
          {settings.inactivity_months > 0 ? (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, fontSize: 14 }}>
              <span className="muted">
                {m.projects.inactivityRow.replace('{n}', formatNumber(settings.inactivity_months, locale))}
              </span>
              <b dir="ltr">{formatNumber(settings.base_rate, locale)}%</b>
            </div>
          ) : null}
          <p style={{ fontSize: 14, color: 'var(--muted)' }}>{m.projects.monthlyNote}</p>
        </section>

        <section className="card" style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 10 }}>
          <h2 style={{ fontSize: 16 }}>{m.projects.previewTitle}</h2>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {preview.map((item) => (
              <span
                key={item.index}
                className={`pill ${item.kind === 'welcome' ? 'pill-green' : 'pill-muted'}`}
                style={{ paddingInline: 10 }}
              >
                {m.projects.previewDeal.replace('{n}', String(item.index))}
                {' · '}
                <b dir="ltr">{formatNumber(item.rate, locale)}%</b>
              </span>
            ))}
          </div>
          <span className="form-note">{m.projects.previewNote}</span>
          <span className="form-note">{m.projects.previewMonthlyNote}</span>
        </section>
      </div>
    </>
  );
}
