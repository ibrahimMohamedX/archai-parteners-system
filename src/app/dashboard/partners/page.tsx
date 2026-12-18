import { Pause, Play, Trash2 } from 'lucide-react';
import { requireAdmin } from '@/lib/auth';
import { getMessages } from '@/lib/i18n-server';
import { listPartners } from '@/lib/queries';
import { AddPartner } from '@/components/admin-forms';
import { CopyButton } from '@/components/copy-button';
import { ConfirmButton } from '@/components/confirm-button';
import { ShareLink } from '@/components/share-link';
import { deletePartnerAction, togglePartnerAction } from '@/app/actions/partners';
import { formatNumber, initials } from '@/lib/format';

export const dynamic = 'force-dynamic';

export default async function PartnersPage() {
  await requireAdmin();
  const { locale, m } = await getMessages();
  const partners = await listPartners();
  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || '').replace(/\/$/, '');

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
    </>
  );
}
