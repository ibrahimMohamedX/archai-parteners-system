import { requireAdmin } from '@/lib/auth';
import { getMessages } from '@/lib/i18n-server';
import { getSettings } from '@/lib/projects';
import { SettingsForm } from '@/components/settings-form';
import { rateSequencePreview } from '@/lib/commission';

export const dynamic = 'force-dynamic';

export default async function SettingsPage() {
  await requireAdmin();
  const { m } = await getMessages();
  const settings = await getSettings();
  const preview = rateSequencePreview(settings, null, [], 8);
  const target = settings.target_type === 'deals' ? settings.target_deals : settings.target_amount;
  const restart = settings.rate_after_target ?? settings.first_rate;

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
          <p style={{ fontSize: 14, color: 'var(--muted)' }}>
            {m.projects.howLine1
              .replace('{first}', String(settings.first_deals))
              .replace('{firstRate}', String(settings.first_rate))}
          </p>
          {target ? (
            <>
              <p style={{ fontSize: 14, color: 'var(--muted)' }}>
                {m.projects.howLine2
                  .replace('{baseRate}', String(settings.base_rate))
                  .replace('{target}', String(target))}
              </p>
              <p style={{ fontSize: 14, color: 'var(--muted)' }}>
                {m.projects.howLine3
                  .replace('{target}', String(target))
                  .replace('{first}', String(settings.first_deals))
                  .replace('{restart}', String(restart))
                  .replace('{baseRate}', String(settings.base_rate))}
              </p>
            </>
          ) : (
            <p style={{ fontSize: 14, color: 'var(--muted)' }}>
              {m.projects.howNoTarget
                .replace('{first}', String(settings.first_deals))
                .replace('{firstRate}', String(settings.first_rate))
                .replace('{baseRate}', String(settings.base_rate))}
            </p>
          )}
        </section>

        <section className="card" style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 10 }}>
          <h2 style={{ fontSize: 16 }}>{m.projects.previewTitle}</h2>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {preview.map((item) => (
              <span
                key={item.index}
                className={`pill ${item.tier === 'first' ? 'pill-green' : 'pill-muted'}`}
                style={{ paddingInline: 10 }}
              >
                {m.projects.previewDeal.replace('{n}', String(item.index))}
                {' · '}
                <b dir="ltr">{item.rate}%</b>
              </span>
            ))}
          </div>
          <span className="form-note">{m.projects.previewNote}</span>
        </section>
      </div>
    </>
  );
}
