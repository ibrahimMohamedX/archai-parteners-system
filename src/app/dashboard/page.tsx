import Link from 'next/link';
import { Activity, ArrowUpRight, BadgeCheck, Link2, Plus, QrCode, TrendingUp, Users } from 'lucide-react';
import { CopyButton } from '@/components/copy-button';
import { ShareLink } from '@/components/share-link';
import { LeadTable } from '@/components/lead-table';
import { requireUser } from '@/lib/auth';
import { getMessages } from '@/lib/i18n-server';
import { getPartnerById, getStats, listLeads, topPartners } from '@/lib/queries';
import { formatNumber, initials } from '@/lib/format';
import { siteOrigin } from '@/lib/origin';
import { qrDataUrl } from '@/lib/qr';

export const dynamic = 'force-dynamic';

export default async function OverviewPage() {
  const user = await requireUser();
  const { locale, m } = await getMessages();
  const isAdmin = user.role === 'admin';
  const partnerId = isAdmin ? null : user.partnerId;

  const [stats, leads, partner, partners] = await Promise.all([
    getStats(partnerId),
    listLeads({ partnerId, limit: 6 }),
    partnerId ? getPartnerById(partnerId) : Promise.resolve(null),
    isAdmin ? topPartners(5) : Promise.resolve([]),
  ]);

  const siteUrl = await siteOrigin();
  const qr = partner ? await qrDataUrl(`${siteUrl}/r/${partner.code}`) : null;

  const hour = new Date().getHours();
  const greeting = (hour < 12 ? m.dash.greetingMorning : m.dash.greetingEvening).replace(
    '{name}',
    (isAdmin ? user.name : partner?.name || user.name).split(' ')[0]
  );
  const conversion = stats.total ? Math.round((stats.won / stats.total) * 100) : 0;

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
            <span>{m.dash.conversion}</span>
            <span className="stat-icon">
              <TrendingUp size={17} />
            </span>
          </div>
          <strong>{formatNumber(conversion, locale)}%</strong>
          <small>{m.dash.wonDeals}</small>
        </div>
      </div>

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
              <a className="btn btn-qr btn-sm" href={qr ?? '#'} download={`archai-partner-${partner.code}.png`}>
                <QrCode size={15} />
                {m.dash.downloadQr}
              </a>
            </div>
          </div>
          <div className="qr-frame">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={qr ?? ''} alt={`QR ${partner.code.toUpperCase()}`} width={132} height={132} />
            <small>{m.dash.qrHint}</small>
          </div>
        </div>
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
