import Link from 'next/link';
import { Activity, ArrowUpRight, BadgeCheck, Link2, Plus, QrCode, TrendingUp, Users } from 'lucide-react';
import { CopyButton } from '@/components/copy-button';
import { ShareLink } from '@/components/share-link';
import { LeadTable } from '@/components/lead-table';
import { requireUser } from '@/lib/auth';
import { getMessages } from '@/lib/i18n-server';
import { getPartnerById, getStats, listLeads, topPartners } from '@/lib/queries';
import { partnerCommissionContext, partnerCommissionSummary } from '@/lib/projects';
import { ensureAdminCode } from '@/lib/admin-codes';
import { rateForDeal } from '@/lib/commission';
import { formatNumber, initials, hourInZone } from '@/lib/format';
import { siteOrigin } from '@/lib/origin';

export const dynamic = 'force-dynamic';

export default async function OverviewPage() {
  const user = await requireUser();
  const { locale, m } = await getMessages();
  const isAdmin = user.role === 'admin';
  const partnerId = isAdmin ? null : user.partnerId;

  const [stats, leads, partner, partners, commissionContext, commissionSummary] = await Promise.all([
    getStats(partnerId),
    listLeads({ partnerId, limit: 6 }),
    partnerId ? getPartnerById(partnerId) : Promise.resolve(null),
    isAdmin ? topPartners(5) : Promise.resolve([]),
    partnerId ? partnerCommissionContext(partnerId) : Promise.resolve(null),
    partnerId ? partnerCommissionSummary(partnerId) : Promise.resolve(null),
  ]);

  const myRate = commissionContext ? rateForDeal(commissionContext) : null;
  const myPlan = myRate?.plan ?? null;
  const myNextPlan = myRate?.nextPlan ?? null;

  const siteUrl = await siteOrigin();
  const adminCode = isAdmin ? await ensureAdminCode(user.id, user.name) : null;
  const qr = partner ? `/api/qr/${partner.code}` : adminCode ? `/api/qr/${adminCode}` : null;

  const hour = hourInZone();
  const greeting = (hour < 12 ? m.dash.greetingMorning : m.dash.greetingEvening).replace(
    '{name}',
    (isAdmin ? user.name : partner?.name || user.name).split(' ')[0]
  );
  // Never over 100%: it is won leads over all leads.
  const conversion = stats.total ? Math.min(100, Math.round((stats.won / stats.total) * 100)) : 0;

  return (
    <>
      <div className="page-head">
        <div>
          <span className="eyebrow">{m.dash.overview}</span>
          <h1 style={{ marginTop: 8 }}>{greeting}</h1>
          <p>{m.dash.overviewSub}</p>
        </div>
        {isAdmin ? (
          <Link className="btn btn-primary" href="/dashboard/partners">
            <Plus size={16} />
            {m.dash.addPartner}
          </Link>
        ) : null}
      </div>

      <div className="stat-grid">
        <div className="stat">
          <div className="stat-top">
            <span>{m.dash.totalLeads}</span>
            <span className="stat-icon">
              <Users size={17} />
            </span>
          </div>
          <strong>{formatNumber(stats.total, locale)}</strong>
          <small>
            {formatNumber(stats.week, locale)} {m.dash.thisWeek}
          </small>
        </div>
        <div className="stat">
          <div className="stat-top">
            <span>{m.dash.newLeads}</span>
            <span className="stat-icon">
              <Activity size={17} />
            </span>
          </div>
          <strong>{formatNumber(stats.fresh, locale)}</strong>
          <small>{m.dash.tableStatus}</small>
        </div>
        <div className="stat">
          <div className="stat-top">
            <span>{m.dash.wonDeals}</span>
            <span className="stat-icon">
              <BadgeCheck size={17} />
            </span>
          </div>
          <strong>{formatNumber(stats.won, locale)}</strong>
          <small>{m.status.won}</small>
        </div>
        <div className="stat">
          <div className="stat-top">
            <span>{m.track.embedded}</span>
          </div>
          <strong>{formatNumber(stats.embedded, locale)}</strong>
          <small>{m.dash.leads}</small>
        </div>
        <div className="stat">
          <div className="stat-top">
            <span>{m.track.software}</span>
          </div>
          <strong>{formatNumber(stats.software, locale)}</strong>
          <small>{m.dash.leads}</small>
        </div>
        <div className="stat">
          <div className="stat-top">
            <span>{m.dash.conversion}</span>
            <span className="stat-icon">
              <TrendingUp size={17} />
            </span>
          </div>
          <strong>{formatNumber(conversion, locale)}%</strong>
          <small>{m.dash.wonDeals}</small>
        </div>
      </div>

      {!isAdmin && partner && myRate && commissionContext ? (
        <div className="stat-grid">
          <div className="stat">
            <div className="stat-top">
              <span>{m.projects.currentRate}</span>
              <span className="stat-icon">
                <TrendingUp size={17} />
              </span>
            </div>
            <strong dir="ltr">{formatNumber(myRate.rate, locale)}%</strong>
            <small>
              {commissionContext.override !== null
                ? m.projects.overrideActive
                : myRate?.kind === 'inactive'
                  ? m.projects.inactiveNote.replace(
                      '{n}',
                      formatNumber(commissionContext.settings.inactivity_months, locale)
                    )
                : myRate?.kind === 'welcome'
                  ? (myRate.welcomeLeft === 1 ? m.projects.welcomeLeftOne : m.projects.welcomeLeft)
                      .replace('{n}', formatNumber(myRate.welcomeLeft, locale))
                      .replace('{rate}', formatNumber(commissionContext.settings.welcome_rate, locale))
                  : myPlan
                    ? m.projects.currentPlanNote
                        .replace('{target}', formatNumber(myPlan.target, locale))
                        .replace('{rate}', formatNumber(myPlan.rate, locale))
                    : myNextPlan
                      ? m.projects.nextPlanNote
                          .replace('{target}', formatNumber(myNextPlan.target, locale))
                          .replace('{rate}', formatNumber(myNextPlan.rate, locale))
                      : m.projects.noPlan}
            </small>
          </div>
          <div className="stat">
            <div className="stat-top">
              <span>{m.projects.totalValue}</span>
            </div>
            <strong>{formatNumber(commissionSummary?.value ?? 0, locale)}</strong>
            <small>{commissionContext.settings.currency}</small>
          </div>
          <div className="stat">
            <div className="stat-top">
              <span>{m.projects.totalCommission}</span>
            </div>
            <strong>{formatNumber(commissionSummary?.commission ?? 0, locale)}</strong>
            <small>{commissionContext.settings.currency}</small>
          </div>
          <div className="stat">
            <div className="stat-top">
              <span>{m.metrics.projects}</span>
            </div>
            <strong>{formatNumber(commissionSummary?.won ?? 0, locale)}</strong>
            <small>
              <Link href="/dashboard/projects">{m.projects.title}</Link>
            </small>
          </div>
        </div>
      ) : null}

      {!isAdmin && partner ? (
        <div className="link-card">
          <div>
            <h2>{m.dash.yourLink}</h2>
            <p>{m.dash.linkHint}</p>
            <div className="copy-box">
              <Link2 size={16} style={{ flex: 'none', opacity: 0.8 }} />
              <ShareLink
                path={`/r/${partner.code}`}
                siteUrl={siteUrl}
                label={m.common.copy}
                copiedLabel={m.common.copied}
              />
            </div>
            <span className="code-badge">
              {m.dash.yourCode}
              <b className="mono" dir="ltr">
                {partner.code.toUpperCase()}
              </b>
              <CopyButton
                value={partner.code.toUpperCase()}
                label={m.common.copy}
                copiedLabel={m.common.copied}
                className="mini-btn"
              />
            </span>
            <div className="link-actions">
              <a className="btn btn-qr btn-sm" href={qr ?? '#'} download={`archai-partner-${partner.code}.png`} target="_blank" rel="noopener">
                <QrCode size={15} />
                {m.dash.downloadQr}
              </a>
            </div>
          </div>
          <div className="qr-frame">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={qr ?? ''} alt={`QR ${partner.code.toUpperCase()}`} width={132} height={132} decoding="async" />
            <small>{m.dash.qrHint}</small>
          </div>
        </div>
      ) : null}

      {isAdmin && adminCode ? (
        <section className="card" style={{ padding: 16, marginBottom: 18, display: 'flex', gap: 16, alignItems: 'center', flexWrap: 'wrap' }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`/api/qr/${adminCode}`} alt={`QR ${adminCode.toUpperCase()}`} width={84} height={84} decoding="async" />
          <div className="grow">
            <div className="muted" style={{ fontSize: 12 }}>{m.admins.code}</div>
            <b dir="ltr" style={{ fontSize: 16 }}>{adminCode.toUpperCase()}</b>
            <div className="muted" style={{ fontSize: 12, marginTop: 6 }}>{m.dash.linkHint}</div>
            <a dir="ltr" href={`${siteUrl}/r/${adminCode}`} style={{ fontSize: 12 }}>
              {siteUrl}/r/{adminCode}
            </a>
          </div>
          <CopyButton value={`${siteUrl}/r/${adminCode}`} label={m.common.copy} copiedLabel={m.common.copied} />
          <a className="btn btn-qr btn-sm" href={`/api/qr/${adminCode}`} download={`archai-admin-${adminCode}.png`} target="_blank" rel="noopener">
            <QrCode size={15} />
            {m.dash.downloadQr}
          </a>
        </section>
      ) : null}

      {isAdmin ? (
        <div className="split">
          <div>
            <div className="section-head-row" style={{ marginBottom: 12 }}>
              <div>
                <h2>{m.dash.recentLeads}</h2>
              </div>
              <Link className="btn btn-ghost btn-sm" href="/dashboard/leads">
                {m.dash.viewAll}
              </Link>
            </div>
            <LeadTable leads={leads} locale={locale} m={m} isAdmin />
          </div>
          <div className="card">
            <div className="card-head">
              <h2>{m.dash.partnersTitle}</h2>
              <Link className="link-quiet" href="/dashboard/partners" aria-label={m.dash.viewAll}>
                <ArrowUpRight size={15} />
              </Link>
            </div>
            <div className="mini-list">
              {partners.length ? (
                partners.map((item) => (
                  <div className="mini-row" key={item.id}>
                    <span className="avatar" style={{ width: 32, height: 32, borderRadius: 9, fontSize: 12 }}>
                      {initials(item.name)}
                    </span>
                    <span className="grow">
                      <b>{item.name}</b>
                      <small>{item.code.toUpperCase()}</small>
                    </span>
                    <span className="mini-count">{formatNumber(item.leads_count, locale)}</span>
                  </div>
                ))
              ) : (
                <div className="empty" style={{ padding: 26 }}>
                  <span>{m.dash.noLeads}</span>
                </div>
              )}
            </div>
          </div>
        </div>
      ) : (
        <>
          <div className="section-head-row" style={{ marginBottom: 12 }}>
            <h2>{m.dash.recentLeads}</h2>
            <Link className="btn btn-ghost btn-sm" href="/dashboard/leads">
              {m.dash.viewAll}
            </Link>
          </div>
          <LeadTable leads={leads} locale={locale} m={m} isAdmin={false} />
        </>
      )}
    </>
  );
}
