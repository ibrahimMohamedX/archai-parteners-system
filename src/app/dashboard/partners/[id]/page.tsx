import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowRight, MessageCircle, Pause, Play, QrCode, TrendingUp, Users } from 'lucide-react';
import { requireAdmin } from '@/lib/auth';
import { getMessages } from '@/lib/i18n-server';
import { countLeads, getPartnerWithStats, listLeads } from '@/lib/queries';
import { togglePartnerAction } from '@/app/actions/partners';
import { CopyButton } from '@/components/copy-button';
import { PartnerCardActions } from '@/components/partner-card-actions';
import { LeadTable } from '@/components/lead-table';
import { ShareLink } from '@/components/share-link';
import { formatDate, formatNumber, initials } from '@/lib/format';
import { siteOrigin } from '@/lib/origin';

export const dynamic = 'force-dynamic';

export default async function PartnerDetailPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const partner = await getPartnerWithStats(id);
  if (!partner) notFound();

  const { locale, m } = await getMessages();
  const siteUrl = await siteOrigin();
  const leads = await listLeads({ partnerId: partner.id, limit: 20 });
  const totalLeads = await countLeads({ partnerId: partner.id });
  const conversion = totalLeads ? Math.round((partner.won_count / totalLeads) * 100) : 0;

  return (
    <>
      <div className="page-head">
        <div>
          <Link className="link-quiet" href="/dashboard/partners">
            <ArrowRight size={14} className="rtl-flip" />
            {m.dash.allPartners}
          </Link>
          <h1 style={{ marginTop: 10, display: 'flex', alignItems: 'center', gap: 12 }}>
            <span className="avatar avatar-lg">{initials(partner.name)}</span>
            {partner.name}
            <span className={`pill ${partner.active ? 'pill-green' : 'pill-muted'}`}>
              <span className="pill-dot" />
              {partner.active ? m.dash.active : m.dash.paused}
            </span>
          </h1>
          <p dir="ltr" style={{ marginTop: 6 }}>
            {partner.phone || partner.email || m.dash.unknown}
          </p>
        </div>
        <div className="cell-actions" style={{ flexWrap: 'wrap', justifyContent: 'flex-start' }}>
          <form action={togglePartnerAction}>
            <input type="hidden" name="id" value={partner.id} />
            <button type="submit" className="btn btn-ghost btn-sm">
              {partner.active ? <Pause size={14} /> : <Play size={14} />}
              {partner.active ? m.dash.pause : m.dash.activate}
            </button>
          </form>
          <PartnerCardActions
            m={m}
            partner={{
              id: partner.id,
              name: partner.name,
              phone: partner.phone,
              email: partner.email,
              leads_count: partner.leads_count,
            }}
          />
        </div>
      </div>

      <div className="partner-detail">
        <section className="card" style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 14 }}>
          <h2 style={{ fontSize: 17 }}>{m.dash.partnerDetails}</h2>

          <div className="partner-code">
            <span dir="ltr">{partner.code.toUpperCase()}</span>
            <CopyButton value={partner.code.toUpperCase()} label={m.common.copy} copiedLabel={m.common.copied} />
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={`/api/qr/${partner.code}`}
              alt={`QR ${partner.code.toUpperCase()}`}
              width={104}
              height={104}
              style={{ borderRadius: 10, background: '#fff', padding: 4 }}
            />
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, minWidth: 0 }}>
              <ShareLink
                path={`/r/${partner.code}`}
                siteUrl={siteUrl}
                label={m.common.copy}
                copiedLabel={m.common.copied}
                className="mini-btn with-text"
              />
              <a className="btn btn-ghost btn-sm" href={`/api/qr/${partner.code}`} download={`archai-partner-${partner.code}.png`}>
                <QrCode size={14} />
                {m.dash.downloadQr}
              </a>
              <a className="btn btn-ghost btn-sm" href={`/r/${partner.code}`} target="_blank" rel="noopener">
                <MessageCircle size={14} />
                {m.dash.openPartnerPage}
              </a>
            </div>
          </div>

          <div className="created-row" style={{ borderTop: '1px solid var(--border)', paddingTop: 12 }}>
            <span className="muted">{m.dash.loginEmail}</span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, minWidth: 0 }}>
              <code dir="ltr" style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {partner.login_email || m.dash.unknown}
              </code>
              {partner.login_email ? (
                <CopyButton value={partner.login_email} label={m.common.copy} copiedLabel={m.common.copied} />
              ) : null}
            </span>
          </div>

          <div className="created-row">
            <span className="muted">{m.dash.memberSince}</span>
            <span>{formatDate(partner.created_at, locale)}</span>
          </div>
        </section>

        <section className="stat-grid" style={{ gridTemplateColumns: 'repeat(2, minmax(0, 1fr))' }}>
          <div className="stat">
            <div className="stat-top">
              <span>{m.dash.totalLeads}</span>
              <span className="stat-icon">
                <Users size={16} />
              </span>
            </div>
            <strong>{formatNumber(totalLeads, locale)}</strong>
          </div>
          <div className="stat">
            <div className="stat-top">
              <span>{m.dash.wonDeals}</span>
              <span className="stat-icon">
                <TrendingUp size={16} />
              </span>
            </div>
            <strong>{formatNumber(partner.won_count, locale)}</strong>
          </div>
          <div className="stat">
            <div className="stat-top">
              <span>{m.dash.conversion}</span>
              <span className="stat-icon">
                <TrendingUp size={16} />
              </span>
            </div>
            <strong>{formatNumber(conversion, locale)}%</strong>
          </div>
          <div className="stat">
            <div className="stat-top">
              <span>{m.dash.newLeads}</span>
              <span className="stat-icon">
                <Users size={16} />
              </span>
            </div>
            <strong>{formatNumber(leads.filter((lead) => lead.status === 'new').length, locale)}</strong>
          </div>
        </section>
      </div>

      <div className="page-head" style={{ marginTop: 8 }}>
        <div>
          <h2 style={{ fontSize: 18 }}>{m.dash.partnerLeads}</h2>
          <p>{m.dash.recentLeads}</p>
        </div>
        <Link className="btn btn-ghost btn-sm" href={`/dashboard/leads?partner=${partner.id}`}>
          {m.dash.viewAll}
        </Link>
      </div>

      {leads.length ? (
        <LeadTable leads={leads} locale={locale} m={m} isAdmin showPartner={false} />
      ) : (
        <div className="table-card">
          <div className="empty">
            <Users size={26} />
            <b>{m.dash.noLeads}</b>
            <span>{m.dash.noLeadsForPartner}</span>
          </div>
        </div>
      )}
    </>
  );
}
