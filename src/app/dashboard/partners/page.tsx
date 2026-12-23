import { Pause, Play, QrCode } from 'lucide-react';
import Link from 'next/link';
import { requireAdmin } from '@/lib/auth';
import { getMessages } from '@/lib/i18n-server';
import { listPartnersPage } from '@/lib/queries';
import { AddPartner } from '@/components/admin-forms';
import { CopyButton } from '@/components/copy-button';
import { PartnerCardActions } from '@/components/partner-card-actions';
import { SearchBox } from '@/components/search-box';
import { ShareLink } from '@/components/share-link';
import { togglePartnerAction } from '@/app/actions/partners';
import { formatNumber, initials } from '@/lib/format';
import { siteOrigin } from '@/lib/origin';
import { toEgyptMobile } from '@/lib/phone';

export const dynamic = 'force-dynamic';

export default async function PartnersPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; q?: string; blocked?: string; deleted?: string }>;
}) {
  await requireAdmin();
  const params = await searchParams;
  const { locale, m } = await getMessages();
  const page = Math.max(1, Number(params.page || '1') || 1);
  const search = (params.q || '').trim();
  const perPage = 24;
  const { rows: partners, total } = await listPartnersPage(page, perPage, search);
  const siteUrl = await siteOrigin();
  const pages = Math.max(1, Math.ceil(total / perPage));
  const pageHref = (nextPage: number) => {
    const next = new URLSearchParams();
    if (search) next.set('q', search);
    if (nextPage > 1) next.set('page', String(nextPage));
    const query = next.toString();
    return `/dashboard/partners${query ? `?${query}` : ''}`;
  };

  return (
    <>
      {params.blocked === 'delete' ? <div className="banner-error" role="alert">{m.dash.partnerDeleteBlocked}</div> : null}
      {params.deleted === '1' ? <div className="banner-success" role="status">{m.dash.partnerDeleted}</div> : null}
      <div className="page-head">
        <div>
          <h1>{m.dash.partnersTitle}</h1>
          <p>{m.dash.partnersSub}</p>
        </div>
        <AddPartner m={m} siteUrl={siteUrl} />
      </div>

      <div className="toolbar">
        <SearchBox placeholder={m.dash.searchPartners} basePath="/dashboard/partners" />
        <span className="pager-info">
          {total} {m.dash.partnersTitle}
        </span>
      </div>

      {partners.length ? (
        <div className="partner-grid">
          {partners.map((partner) => (
            <article className="card partner-card" key={partner.id}>
              <div className="partner-card-head">
                <span className="avatar avatar-lg">{initials(partner.name)}</span>
                <span className="grow">
                  <b>{partner.name}</b>
                  <small dir="ltr">
                    {(() => {
                      const tel = toEgyptMobile(partner.phone);
                      if (tel.ok) {
                        return (
                          <a className="link-quiet" href={`tel:+${tel.international}`}>
                            {partner.phone}
                          </a>
                        );
                      }
                      return partner.phone || partner.email || m.dash.unknown;
                    })()}
                  </small>
                </span>
                <span className={`pill ${partner.active ? 'pill-green' : 'pill-muted'}`}>
                  <span className="pill-dot" />
                  {partner.active ? m.dash.active : m.dash.paused}
                </span>
              </div>

              <div className="partner-code">
                <span dir="ltr">{partner.code.toUpperCase()}</span>
                <CopyButton value={partner.code.toUpperCase()} label={m.common.copy} copiedLabel={m.common.copied} />
              </div>

              <div className="partner-qr-row">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={`/api/qr/${partner.code}`}
                  alt={`QR ${partner.code.toUpperCase()}`}
                  width={68}
                  height={68}
                  loading="lazy"
                  decoding="async"
                />
                <div className="grow">
                  <a className="btn btn-ghost btn-sm" href={`/api/qr/${partner.code}`} download={`archai-partner-${partner.code}.png`}>
                    <QrCode size={14} />
                    {m.dash.downloadQr}
                  </a>
                  {partner.login_email ? (
                    <small dir="ltr" style={{ display: 'block', marginTop: 6, color: 'var(--muted)', fontSize: 11 }}>
                      {partner.login_email}
                    </small>
                  ) : null}
                </div>
              </div>

              <div className="partner-meta">
                <span>
                  {m.dash.leadsCount}: <b>{formatNumber(partner.leads_count, locale)}</b>
                </span>
                <span>
                  {m.status.won}: <b>{formatNumber(partner.won_count, locale)}</b>
                </span>
                {partner.has_login ? <span className="pill pill-violet">{m.dash.partnerRole}</span> : null}
              </div>

              <div className="partner-meta" style={{ borderTop: '1px solid var(--border)', paddingTop: 12 }}>
                <ShareLink
                  path={`/r/${partner.code}`}
                  siteUrl={siteUrl}
                  label={m.common.copy}
                  copiedLabel={m.common.copied}
                  className="mini-btn with-text"
                />
                <Link className="btn btn-ghost btn-sm" href={`/dashboard/partners/${partner.id}`}>
                  {m.dash.details}
                </Link>
              </div>

              <div className="partner-meta" style={{ borderTop: '1px solid var(--border)', paddingTop: 12 }}>
                <div className="partner-actions">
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
            </article>
          ))}
        </div>
      ) : (
        <div className="table-card">
          <div className="empty">
            <b>{search ? m.dash.partnersTitle : m.dash.partnersTitle}</b>
            <span>{search ? m.dash.searchPartners : m.dash.partnersSub}</span>
          </div>
        </div>
      )}

      {pages > 1 ? (
        <div className="pager">
          {page > 1 ? (
            <Link className="btn btn-ghost btn-sm" href={pageHref(page - 1)}>
              {m.common.prev}
            </Link>
          ) : null}
          <span className="pager-info">
            {page} / {pages} — {total} {m.dash.partnersTitle}
          </span>
          {page < pages ? (
            <Link className="btn btn-ghost btn-sm" href={pageHref(page + 1)}>
              {m.common.next}
            </Link>
          ) : null}
        </div>
      ) : null}
    </>
  );
}
