import { Pause, Play, QrCode, Trash2 } from 'lucide-react';
import { requireAdmin } from '@/lib/auth';
import { getMessages } from '@/lib/i18n-server';
import { listPartnersPage } from '@/lib/queries';
import { AddPartner } from '@/components/admin-forms';
import { CopyButton } from '@/components/copy-button';
import { ConfirmButton } from '@/components/confirm-button';
import { ShareLink } from '@/components/share-link';
import { deletePartnerAction, togglePartnerAction } from '@/app/actions/partners';
import { formatNumber, initials } from '@/lib/format';
import Link from 'next/link';
import { siteOrigin } from '@/lib/origin';

export const dynamic = 'force-dynamic';

export default async function PartnersPage({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  await requireAdmin();
  const params = await searchParams;
  const { locale, m } = await getMessages();
  const page = Math.max(1, Number(params.page || '1') || 1);
  const perPage = 24;
  const { rows: partners, total } = await listPartnersPage(page, perPage);
  const siteUrl = await siteOrigin();
  const pages = Math.max(1, Math.ceil(total / perPage));

  return (
    <>
      <div className="page-head">
        <div>
          <span className="eyebrow">{m.dash.partners}</span>
          <h1 style={{ marginTop: 8 }}>{m.dash.partnersTitle}</h1>
          <p>{m.dash.partnersSub}</p>
        </div>
        <AddPartner m={m} siteUrl={siteUrl} />
      </div>

      {partners.length ? (
        <div className="partner-grid">
          {partners.map((partner) => (
            <article className="card partner-card" key={partner.id}>
              <div className="partner-card-head">
                <span className="avatar avatar-lg">{initials(partner.name)}</span>
                <span className="grow">
                  <b>{partner.name}</b>
                  <small dir="ltr">{partner.phone || partner.email || m.dash.unknown}</small>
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
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/api/qr/${partner.code}`} alt={`QR ${partner.code.toUpperCase()}`} width={68} height={68} loading="lazy" decoding="async" />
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
                <div className="partner-actions">
                  <form action={togglePartnerAction}>
                    <input type="hidden" name="id" value={partner.id} />
                    <button type="submit" className="btn btn-ghost btn-sm">
                      {partner.active ? <Pause size={14} /> : <Play size={14} />}
                      {partner.active ? m.dash.pause : m.dash.activate}
                    </button>
                  </form>
                  {partner.leads_count === 0 ? (
                    <form action={deletePartnerAction}>
                      <input type="hidden" name="id" value={partner.id} />
                      <ConfirmButton className="icon-btn" message={m.dash.deleteBlocked} title={m.dash.delete}>
                        <Trash2 size={15} />
                      </ConfirmButton>
                    </form>
                  ) : null}
                </div>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="table-card">
          <div className="empty">
            <b>{m.dash.partnersTitle}</b>
            <span>{m.dash.partnersSub}</span>
          </div>
        </div>
      )}

      {pages > 1 ? (
        <div className="pager">
          {page > 1 ? (
            <Link className="btn btn-ghost btn-sm" href={`/dashboard/partners?page=${page - 1}`}>
              {m.common.prev}
            </Link>
          ) : null}
          <span className="pager-info">
            {page} / {pages} — {total} {m.dash.partnersTitle}
          </span>
          {page < pages ? (
            <Link className="btn btn-ghost btn-sm" href={`/dashboard/partners?page=${page + 1}`}>
              {m.common.next}
            </Link>
          ) : null}
        </div>
      ) : null}
    </>
  );
}
