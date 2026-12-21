import Link from 'next/link';
import { QrCode } from 'lucide-react';
import { requireAdmin } from '@/lib/auth';
import { getMessages } from '@/lib/i18n-server';
import { ensureAdminCode, listAdmins } from '@/lib/admin-codes';
import { CopyButton } from '@/components/copy-button';
import { ShareLink } from '@/components/share-link';
import { siteOrigin } from '@/lib/origin';
import { formatNumber } from '@/lib/format';

export const dynamic = 'force-dynamic';

export default async function AdminsPage() {
  await requireAdmin();
  const { locale, m } = await getMessages();
  const siteUrl = await siteOrigin();
  const admins = await listAdmins();

  const rows = await Promise.all(
    admins.map(async (admin) => ({ ...admin, code: admin.code || (await ensureAdminCode(admin.id, admin.name)) }))
  );

  return (
    <>
      <div className="page-head">
        <div>
          <span className="eyebrow">{m.admins.title}</span>
          <h1 style={{ marginTop: 8 }}>{m.admins.title}</h1>
          <p>{m.admins.sub}</p>
        </div>
      </div>

      <div className="partner-grid">
        {rows.map((admin) => (
          <section className="card partner-card" key={admin.id}>
            <div className="partner-card-head">
              <div className="grow">
                <b>{admin.name}</b>
                <small dir="ltr">{admin.email}</small>
              </div>
              <span className="pill pill-violet">
                {formatNumber(admin.leads, locale)} {m.admins.leads}
              </span>
            </div>
            <div className="partner-code">
              <span dir="ltr">{admin.code.toUpperCase()}</span>
              <CopyButton value={admin.code.toUpperCase()} label={m.common.copy} copiedLabel={m.common.copied} />
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={`/api/qr/${admin.code}`}
                alt={`QR ${admin.code.toUpperCase()}`}
                width={88}
                height={88}
                style={{ borderRadius: 10, background: '#fff', padding: 4 }}
              />
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, minWidth: 0 }}>
                <ShareLink
                  path={`/r/${admin.code}`}
                  siteUrl={siteUrl}
                  label={m.common.copy}
                  copiedLabel={m.common.copied}
                  className="mini-btn with-text"
                />
                <a className="btn btn-ghost btn-sm" href={`/api/qr/${admin.code}`} download={`archai-admin-${admin.code}.png`}>
                  <QrCode size={14} />
                  {m.dash.downloadQr}
                </a>
                <Link className="btn btn-ghost btn-sm" href={`/dashboard/admins/${admin.id}`}>
                  {m.admins.open}
                </Link>
              </div>
            </div>
          </section>
        ))}
      </div>
    </>
  );
}
