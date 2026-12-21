import Link from 'next/link';
import { ArrowRight, MessageCircle } from 'lucide-react';
import { Brand } from '@/components/brand';
import { LangToggle, ThemeToggle } from '@/components/toggles';
import { LeadPage } from '@/components/lead-page';
import { getMessages } from '@/lib/i18n-server';
import { getTheme } from '@/lib/theme';
import { getPartnerByCode } from '@/lib/queries';
import { adminByCode } from '@/lib/admin-codes';
import { buildDirectMessage, whatsappLink, whatsappNumber } from '@/lib/whatsapp';
import { getSettings } from '@/lib/projects';
import { headers } from 'next/headers';
import { hit } from '@/lib/throttle';

export const dynamic = 'force-dynamic';

export default async function ReferralPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const { locale, m } = await getMessages();

  // A referral link is public, so it is scraped. Cap the page per address.
  const bag = await headers();
  const ip = (bag.get('x-forwarded-for') || '').split(',')[0].trim() || 'local';
  const allowed = await hit(`r:${ip}`, 25, 600, 0);
  if (!allowed.allowed) {
    return (
      <div className="public">
        <main className="wrap" style={{ padding: '48px 0' }}>
          <h1 style={{ fontSize: 22, marginBottom: 8 }}>{locale === 'ar' ? 'طلبات كتير' : 'Too many requests'}</h1>
          <p className="muted">
            {locale === 'ar'
              ? 'جرّب تاني بعد شوية، أو كلم فريق أراكي على واتساب.'
              : 'Try again in a little while, or message the Archai team on WhatsApp.'}
          </p>
        </main>
      </div>
    );
  }

  const theme = await getTheme();
  const partnerRecord = await getPartnerByCode(code);
  // An admin's own code works here too, so a lead can be credited to that admin.
  const adminRecord = partnerRecord ? null : await adminByCode(code);
  const partner = partnerRecord ?? (adminRecord ? { ...adminRecord, phone: adminRecord.phone || '' } : null);
  const themeLabels =
    locale === 'ar' ? { light: 'فاتح', dark: 'داكن', system: 'النظام' } : { light: 'Light', dark: 'Dark', system: 'System' };

  const directUrl = partner
    ? whatsappLink(
        buildDirectMessage({
          locale,
          templates: (await getSettings()).message_templates,
          partnerName: partner.name,
          partnerPhone: partner.phone,
          code: partner.code,
        })
      )
    : `https://wa.me/${whatsappNumber()}`;

  return (
    <div className="public">
      <header className="wrap pub-nav">
        <Brand sub={m.brand.sub} />
        <div className="pub-nav-actions">
          <LangToggle current={locale} labels={{ ar: 'عربي', en: 'EN' }} />
          <ThemeToggle current={theme} labels={themeLabels} />
        </div>
      </header>

      <main className="wrap" style={{ paddingBottom: 56 }}>
        {partner ? (
          <LeadPage
            code={partner.code}
            partnerName={partner.name}
            m={m}
            locale={locale}
            adminName={adminRecord ? adminRecord.name : null}
          />
        ) : (
          <div className="lead-form-card" style={{ maxWidth: 560, margin: '40px auto' }}>
            <div className="auth-head">
              <h1 style={{ fontSize: 24 }}>{m.lead.invalidLink}</h1>
              <p>{m.lead.invalidLinkBody}</p>
            </div>
            <a className="btn wa-btn" href={directUrl} target="_blank" rel="noopener">
              <MessageCircle size={17} />
              {m.landing.ctaSecondary}
            </a>
            <Link className="link-quiet" href="/">
              <ArrowRight size={14} className="rtl-flip" />
              {m.login.backHome}
            </Link>
          </div>
        )}
      </main>

      <footer className="wrap pub-footer">
        <span>{m.landing.footer}</span>
        <span className="mono">{m.landing.footerNote}</span>
      </footer>
    </div>
  );
}
