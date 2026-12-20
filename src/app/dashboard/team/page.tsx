import { Pause, Play } from 'lucide-react';
import { requireAdmin } from '@/lib/auth';
import { getMessages } from '@/lib/i18n-server';
import { listUsers } from '@/lib/queries';
import { AddAdmin } from '@/components/admin-forms';
import { SearchBox } from '@/components/search-box';
import { ResetRequests } from '@/components/reset-requests';
import { pendingResets } from '@/lib/password-resets';
import { TeamRowActions } from '@/components/team-row-actions';
import { toggleUserAction } from '@/app/actions/team';
import { formatDate, initials } from '@/lib/format';

export const dynamic = 'force-dynamic';

export default async function TeamPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const me = await requireAdmin();
  const params = await searchParams;
  const { locale, m } = await getMessages();
  const search = (params.q || '').trim();
  const admins = await listUsers('admin', search);
  const resetRequests = await pendingResets();

  return (
    <>
      <div className="page-head">
        <div>
          <span className="eyebrow">{m.dash.team}</span>
          <h1 style={{ marginTop: 8 }}>{m.dash.teamTitle}</h1>
          <p>{m.dash.teamSub}</p>
        </div>
        <AddAdmin m={m} />
      </div>

      <div className="toolbar">
        <SearchBox placeholder={m.dash.searchTeam} basePath="/dashboard/team" />
        <span className="pager-info">
          {admins.length} {m.dash.teamTitle}
        </span>
      </div>

      <ResetRequests requests={resetRequests} m={m} />

      <div className="table-card">
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>{m.setup.name}</th>
                <th>{m.setup.email}</th>
                <th>{m.dash.memberSince}</th>
                <th>{m.dash.tableStatus}</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {admins.map((admin) => (
                <tr key={admin.id}>
                  <td data-label={m.setup.name}>
                    <div className="cell-person">
                      <span className="avatar">{initials(admin.name)}</span>
                      <span>
                        <b>
                          {admin.name}
                          {admin.id === me.id ? (
                            <span className="pill pill-violet" style={{ marginInlineStart: 8, height: 20, fontSize: 10 }}>
                              {m.dash.you}
                            </span>
                          ) : null}
                        </b>
                        <small>{m.dash.adminRole}</small>
                      </span>
                    </div>
                  </td>
                  <td data-label={m.setup.email}>
                    <span className="mono" dir="ltr" style={{ fontSize: 13 }}>
                      {admin.email}
                    </span>
                  </td>
                  <td data-label={m.dash.memberSince}>
                    <span className="muted" style={{ fontSize: 13 }}>
                      {formatDate(admin.created_at, locale)}
                    </span>
                  </td>
                  <td data-label={m.dash.tableStatus}>
                    <span className={`pill ${admin.active ? 'pill-green' : 'pill-muted'}`}>
                      <span className="pill-dot" />
                      {admin.active ? m.dash.active : m.dash.paused}
                    </span>
                  </td>
                  <td>
                    <div className="cell-actions">
                      {admin.id === me.id ? null : (
                        <form action={toggleUserAction}>
                          <input type="hidden" name="id" value={admin.id} />
                          <button type="submit" className="btn btn-ghost btn-sm">
                            {admin.active ? <Pause size={14} /> : <Play size={14} />}
                            {admin.active ? m.dash.deactivate : m.dash.activateUser}
                          </button>
                        </form>
                      )}
                      <TeamRowActions
                        m={m}
                        admin={{ id: admin.id, name: admin.name, email: admin.email }}
                        isSelf={admin.id === me.id}
                      />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
