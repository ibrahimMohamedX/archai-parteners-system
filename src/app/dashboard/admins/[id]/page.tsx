import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowRight } from 'lucide-react';
import { requireAdmin } from '@/lib/auth';
import { getMessages } from '@/lib/i18n-server';
import { one, q } from '@/lib/db';
import { ensureAdminCode } from '@/lib/admin-codes';
import { LeadTable } from '@/components/lead-table';
import { formatNumber } from '@/lib/format';
import type { Lead } from '@/lib/types';

export const dynamic = 'force-dynamic';

export default async function AdminDetailPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const { locale, m } = await getMessages();

  const admin = await one<{ id: string; name: string; email: string; phone: string | null; code: string | null }>(
    "select id, name, email, phone, code from users where id = $1 and role = 'admin'",
    [id]
  );
  if (!admin) notFound();

  const code = admin.code || (await ensureAdminCode(admin.id, admin.name));
  const leads = await q<Lead>('select * from leads where admin_id = $1 order by created_at desc limit 50', [admin.id]);
  const projects = await q<{ id: string; title: string; value: number | null; status: string; created_at: string }>(
    `select p.id, p.title, p.value::float8 as value, p.status, p.created_at
       from projects p
      where p.admin_id = $1 or p.lead_id in (select id from leads where admin_id = $1)
      order by p.created_at desc limit 50`,
    [admin.id]
  );
  const won = projects.filter((project) => project.status === 'won');
  const total = won.reduce((sum, project) => sum + (project.value || 0), 0);

  return (
    <>
      <div className="page-head">
        <div>
          <Link className="link-quiet" href="/dashboard/admins">
            <ArrowRight size={14} className="rtl-flip" />
            {m.admins.title}
          </Link>
          <h1 style={{ marginTop: 10 }}>{admin.name}</h1>
          <p dir="ltr">{admin.email}</p>
        </div>
      </div>

      <div className="stat-grid">
        <div className="stat">
          <div className="stat-top">
            <span>{m.admins.code}</span>
          </div>
          <strong dir="ltr" style={{ fontSize: 16 }}>
            {code.toUpperCase()}
          </strong>
        </div>
        <div className="stat">
          <div className="stat-top">
            <span>{m.admins.leads}</span>
          </div>
          <strong>{formatNumber(leads.length, locale)}</strong>
        </div>
        <div className="stat">
          <div className="stat-top">
            <span>{m.admins.deals}</span>
          </div>
          <strong>{formatNumber(won.length, locale)}</strong>
        </div>
        <div className="stat">
          <div className="stat-top">
            <span>{m.projects.totalValue}</span>
          </div>
          <strong>{formatNumber(total, locale)}</strong>
        </div>
      </div>

      <div className="page-head" style={{ marginTop: 8 }}>
        <div>
          <h2 style={{ fontSize: 18 }}>{m.admins.deals}</h2>
        </div>
      </div>
      {projects.length ? (
        <div className="table-card">
          <table className="table">
            <thead>
              <tr>
                <th>{m.projects.projectTitle}</th>
                <th>{m.projects.value}</th>
                <th>{m.projects.status}</th>
              </tr>
            </thead>
            <tbody>
              {projects.map((project) => (
                <tr key={project.id}>
                  <td>
                    <Link href={`/dashboard/projects/${project.id}`}>{project.title}</Link>
                  </td>
                  <td className="mono" dir="ltr">
                    {project.value === null ? m.projects.noValue : formatNumber(project.value, locale)}
                  </td>
                  <td>{project.status === 'won' ? m.projects.statusWon : project.status === 'lost' ? m.projects.statusLost : m.projects.statusOpen}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="table-card">
          <div className="empty">{m.projects.emptyBody}</div>
        </div>
      )}

      <div className="page-head" style={{ marginTop: 8 }}>
        <div>
          <h2 style={{ fontSize: 18 }}>{m.admins.leads}</h2>
        </div>
      </div>
      {leads.length ? (
        <LeadTable leads={leads} locale={locale} m={m} isAdmin showPartner={false} />
      ) : (
        <div className="table-card">
          <div className="empty">{m.dash.noLeads}</div>
        </div>
      )}
    </>
  );
}
