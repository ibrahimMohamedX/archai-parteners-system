import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowRight, MessageCircle, Pause, Play, QrCode, Users } from 'lucide-react';
import { requireAdmin } from '@/lib/auth';
import { getMessages } from '@/lib/i18n-server';
import { countLeads, countLeadsByTrack, getPartnerWithStats, listLeads } from '@/lib/queries';
import { listProjects, partnerCommissionContext, partnerCommissionSummary, partnerMetrics } from '@/lib/projects';
import { rateForDeal } from '@/lib/commission';
import { togglePartnerAction } from '@/app/actions/partners';
import { CopyButton } from '@/components/copy-button';
import { PartnerCardActions } from '@/components/partner-card-actions';
import { OverrideForm } from '@/components/override-form';
import { LeadTable } from '@/components/lead-table';
import { ShareLink } from '@/components/share-link';
import { PartnerContactCard } from '@/components/partner-contact-forms';
import { DateField } from '@/components/date-field';
import { pendingEmailChange } from '@/lib/contact-changes';
import { formatDate, formatNumber, initials } from '@/lib/format';
import { siteOrigin } from '@/lib/origin';
import { toEgyptMobile } from '@/lib/phone';

export const dynamic = 'force-dynamic';

export default async function PartnerDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ from?: string; to?: string }>;
}) {
  await requireAdmin();
  const { id } = await params;
  const query = await searchParams;
  const partner = await getPartnerWithStats(id);
  if (!partner) notFound();

  const { locale, m } = await getMessages();
  const siteUrl = await siteOrigin();
  const from = query.from ? `${query.from}T00:00:00` : null;
  const to = query.to ? `${query.to}T23:59:59.999` : null;

  const pendingChange = await pendingEmailChange(partner.id);

  const [leads, totalLeads, metrics, context, summary, projects] = await Promise.all([
    listLeads({ partnerId: partner.id, limit: 20 }),
    countLeads({ partnerId: partner.id }),
    partnerMetrics(partner.id, from, to),
    partnerCommissionContext(partner.id),
    partnerCommissionSummary(partner.id),
    listProjects({ partnerId: partner.id, limit: 10 }),
  ]);
  const trackSplit = await countLeadsByTrack({ partnerId: partner.id });

  const nextRate = rateForDeal(context);
  const settings = context.settings;
  const plan = nextRate.plan;
  const nextPlan = nextRate.nextPlan;
  const monthTarget = nextRate.monthTarget;
  const monthDeals = nextRate.monthDeals;
  const monthPercent = nextRate.monthPercent;
  const currency = settings.currency;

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

      <form className="toolbar" method="get" action={`/dashboard/partners/${partner.id}`}>
        <DateField id="pd-from" name="from" defaultValue={query.from || ''} locale={locale} label={m.metrics.from} />
        <DateField id="pd-to" name="to" defaultValue={query.to || ''} locale={locale} label={m.metrics.to} />
        <button className="btn btn-ghost btn-sm" type="submit">
          {m.metrics.apply}
        </button>
        {query.from || query.to ? (
          <Link className="btn btn-ghost btn-sm" href={`/dashboard/partners/${partner.id}`}>
            {m.metrics.allTime}
          </Link>
        ) : null}
      </form>

      <div className="stat-grid">
        <div className="stat">
          <div className="stat-top">
            <span>{m.metrics.leadsCount}</span>
            <span className="stat-icon">
              <Users size={16} />
            </span>
          </div>
          <strong>{formatNumber(metrics.leads, locale)}</strong>
        </div>
        <div className="stat">
          <div className="stat-top">
            <span>{m.metrics.conversion}</span>
          </div>
          <strong>{formatNumber(metrics.conversion, locale)}%</strong>
          <small>
            {m.metrics.wonDeals}: {formatNumber(metrics.won, locale)}
          </small>
        </div>
        <div className="stat">
          <div className="stat-top">
            <span>{m.metrics.workRate}</span>
          </div>
          <strong>{formatNumber(metrics.workRate, locale)}%</strong>
        </div>
        <div className="stat">
          <div className="stat-top">
            <span>{m.projects.currentRate}</span>
          </div>
          <strong dir="ltr">{formatNumber(nextRate.rate, locale)}%</strong>
          <small>
            {context.override !== null
              ? m.projects.overrideActive
              : nextRate.kind === 'inactive'
                ? m.projects.inactiveNote.replace('{n}', formatNumber(settings.inactivity_months, locale))
              : nextRate.kind === 'welcome'
                ? (nextRate.welcomeLeft === 1 ? m.projects.welcomeLeftOne : m.projects.welcomeLeft)
                    .replace('{n}', formatNumber(nextRate.welcomeLeft, locale))
                    .replace('{rate}', formatNumber(settings.welcome_rate, locale))
                : plan
                  ? nextPlan
                    ? m.projects.nextPlanNote
                        .replace('{target}', formatNumber(nextPlan.target, locale))
                        .replace('{rate}', formatNumber(nextPlan.rate, locale))
                    : m.projects.topPlan
                  : m.projects.noPlan}
          </small>
        </div>
        <div className="stat">
          <div className="stat-top">
            <span>{m.projects.totalValue}</span>
          </div>
          <strong>{formatNumber(summary?.value ?? 0, locale)}</strong>
          <small>{currency}</small>
        </div>
        <div className="stat">
          <div className="stat-top">
            <span>{m.projects.totalCommission}</span>
          </div>
          <strong>{formatNumber(summary?.commission ?? 0, locale)}</strong>
          <small>{currency}</small>
        </div>
        <div className="stat">
          <div className="stat-top">
            <span>{m.metrics.projects}</span>
          </div>
          <strong>{formatNumber(summary?.won ?? 0, locale)}</strong>
          <small>
            {m.metrics.openProjects}: {formatNumber(metrics.projectsOpen, locale)}
          </small>
        </div>
        <div className="stat">
          <div className="stat-top">
            <span>{m.projects.targetProgress}</span>
          </div>
          <strong>
            {monthTarget === null
              ? m.projects.noPlan
              : m.projects.planOf
                  .replace('{done}', formatNumber(monthDeals, locale))
                  .replace('{target}', formatNumber(monthTarget, locale))}
          </strong>
          <small>
            {monthTarget === null
              ? `${formatNumber(settings.base_rate, locale)}%`
              : `${formatNumber(monthPercent ?? 0, locale)}%${
                  plan ? ` · ${formatNumber(plan.rate, locale)}%` : ''
                }`}
          </small>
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

          <div style={{ borderTop: '1px solid var(--border)', paddingTop: 12, display: 'flex', flexDirection: 'column', gap: 8 }}>
            <span className="form-note">
              {[
                m.projects.welcomeRow
                  .replace('{n}', formatNumber(settings.welcome_deals, locale))
                  .replace('{rate}', formatNumber(settings.welcome_rate, locale)),
                ...settings.plans.map((item) =>
                  m.projects.planRow
                    .replace('{target}', formatNumber(item.target, locale))
                    .replace('{rate}', formatNumber(item.rate, locale))
                ),
              ].join(' · ')}
            </span>
            <OverrideForm m={m} partnerId={partner.id} override={context.override} />
          </div>
        </section>

        <PartnerContactCard
          m={m}
          partnerId={partner.id}
          email={partner.email || null}
          facebook={partner.facebook || null}
          faculty={(partner as { faculty?: string | null }).faculty || null}
          university={(partner as { university?: string | null }).university || null}
          passwordAllowed={Boolean((partner as { password_change_allowed?: boolean }).password_change_allowed)}
          pendingEmail={pendingChange?.new_email || null}
        />

        <section className="card" style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div className="panel-head">
            <h2 style={{ fontSize: 16 }}>{m.projects.title}</h2>
            <Link className="btn btn-ghost btn-sm" href={`/dashboard/projects?partner=${partner.id}`}>
              {m.dash.viewAll}
            </Link>
          </div>
          {projects.length ? (
            projects.map((project) => (
              <div className="created-row" key={project.id}>
                <Link href={`/dashboard/projects/${project.id}`}>{project.title}</Link>
                <span className="mono" dir="ltr">
                  {project.value === null ? m.projects.noValue : formatNumber(project.value, locale)}
                  {' · '}
                  {project.rate_applied === null ? '—' : `${formatNumber(project.rate_applied, locale)}%`}
                </span>
              </div>
            ))
          ) : (
            <span className="form-note">{m.projects.emptyBody}</span>
          )}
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

      <p className="form-note" style={{ marginBottom: 10 }}>
        {m.track.embedded}: {formatNumber(trackSplit.embedded, locale)} · {m.track.software}:{' '}
        {formatNumber(trackSplit.software, locale)} · {m.track.none}: {formatNumber(trackSplit.none, locale)}
      </p>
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
