import { MessageCircle, Phone, Users } from 'lucide-react';
import type { Lead, LeadStatus } from '@/lib/types';
import type { Locale, Messages } from '@/lib/i18n';
import { formatDateTime, initials } from '@/lib/format';
import { toEgyptMobile } from '@/lib/phone';
import { LeadStatusSelect } from './lead-status';

export function LeadTable({
  leads,
  locale,
  m,
  isAdmin,
  showPartner = true,
  vipLabel,
}: {
  leads: Lead[];
  locale: Locale;
  m: Messages;
  isAdmin: boolean;
  showPartner?: boolean;
  vipLabel?: string;
}) {
  if (!leads.length) {
    return (
      <div className="table-card">
        <div className="empty">
          <Users size={26} />
          <b>{m.dash.noLeads}</b>
          <span>{m.dash.noLeadsBody}</span>
        </div>
      </div>
    );
  }

  return (
    <div className="table-card">
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>{m.dash.tableContact}</th>
              {isAdmin && showPartner ? <th>{m.dash.tablePartner}</th> : null}
              <th>{m.dash.tableDesc}</th>
              <th>{m.dash.tableDate}</th>
              <th>{m.dash.tableStatus}</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {leads.map((lead) => {
              const statusLabels: Record<LeadStatus, string> = m.status;
              return (
                <tr key={lead.id}>
                  <td data-label={m.dash.tableContact}>
                    <div className="cell-person">
                      <span className="avatar">{initials(lead.name)}</span>
                      <span>
                        <b>
                          <a href={`/dashboard/leads/${lead.id}`}>{lead.name}</a>
                          {lead.track ? (
                            <span
                              className={`pill ${lead.track === 'embedded' ? 'pill-violet' : 'pill-muted'}`}
                              style={{ marginInlineStart: 8, height: 20, fontSize: 10 }}
                            >
                              {lead.track === 'embedded' ? m.track.embeddedShort : m.track.softwareShort}
                            </span>
                          ) : (
                            <span className="pill pill-muted" style={{ marginInlineStart: 8, height: 20, fontSize: 10 }}>
                              {m.track.none}
                            </span>
                          )}
                          {lead.admin_id ? (
                            <span className="pill pill-violet" style={{ marginInlineStart: 8, height: 20, fontSize: 10 }}>
                              {vipLabel || m.adminLead.vip}
                            </span>
                          ) : null}
                          {lead.duplicate ? (
                            <span className="pill pill-muted" style={{ marginInlineStart: 8, height: 20, fontSize: 10 }}>
                              {m.dash.duplicate}
                            </span>
                          ) : null}
                        </b>
                        <small dir="ltr">{lead.phone}</small>
                      </span>
                    </div>
                  </td>
                  {isAdmin && showPartner ? (
                    <td data-label={m.dash.tablePartner}>
                      <b style={{ fontWeight: 600 }}>{lead.partner_name || lead.admin_name}</b>
                      <div className="faint mono" style={{ fontSize: 11 }}>
                        {lead.partner_code?.toUpperCase() || (lead.admin_name ? m.adminLead.via : '')}
                      </div>
                    </td>
                  ) : null}
                  <td data-label={m.dash.tableDesc} className="cell-wide">
                    <div className="cell-desc">
                      {lead.description || <span className="faint">{m.lead.projectUnset}</span>}
                    </div>
                  </td>
                  <td data-label={m.dash.tableDate}>
                    <span className="muted" style={{ fontSize: 13 }}>
                      {formatDateTime(lead.created_at, locale)}
                    </span>
                  </td>
                  <td data-label={m.dash.tableStatus}>
                    {isAdmin ? (
                      <LeadStatusSelect id={lead.id} status={lead.status} labels={statusLabels} m={m} />
                    ) : (
                      <span className={`pill status-${lead.status}`} style={{ border: '1px solid', height: 26 }}>
                        <span className="pill-dot" />
                        {statusLabels[lead.status]}
                      </span>
                    )}
                  </td>
                  <td data-label="">
                    <div className="cell-actions">
                      {(() => {
                        const mobile = toEgyptMobile(lead.phone);
                        if (!mobile.ok) {
                          return (
                            <span className="faint" style={{ fontSize: 11 }} title={m.apply.phoneNeedsFix}>
                              {m.apply.phoneInvalidShort}
                            </span>
                          );
                        }
                        return (
                          <>
                            <a
                              className="icon-btn"
                              href={`https://wa.me/${mobile.international}`}
                              target="_blank"
                              rel="noopener"
                              aria-label={m.dash.openWhatsApp}
                              title={m.dash.openWhatsApp}
                            >
                              <MessageCircle size={15} />
                            </a>
                            <a className="icon-btn" href={`tel:+${mobile.international}`} aria-label={m.dash.call} title={m.dash.call}>
                              <Phone size={15} />
                            </a>
                          </>
                        );
                      })()}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
