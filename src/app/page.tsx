import Link from 'next/link';
import { BadgeCheck, Link2, MessageCircle, Send, Sparkles } from 'lucide-react';
import { Brand, Forward } from '@/components/brand';
import { LangToggle, ThemeToggle } from '@/components/toggles';
import { getMessages } from '@/lib/i18n-server';
import { getTheme } from '@/lib/theme';

export default async function HomePage() {
  const { locale, m } = await getMessages();
  const theme = await getTheme();

  const themeLabels =
    locale === 'ar' ? { light: 'فاتح', dark: 'داكن', system: 'النظام' } : { light: 'Light', dark: 'Dark', system: 'System' };

  return (
    <div className="public">
      <header className="wrap pub-nav">
        <Brand sub={m.brand.sub} />
        <div className="pub-nav-actions">
          <LangToggle current={locale} labels={{ ar: 'عربي', en: 'EN' }} />
          <ThemeToggle current={theme} labels={themeLabels} />
          <Link className="btn btn-ghost btn-sm" href="/apply">
            {m.apply.linkApply}
          </Link>
          <Link className="btn btn-ghost btn-sm" href="/login">
            {m.landing.navLogin}
          </Link>
        </div>
      </header>

      <main>
        <section className="wrap hero">
          <div className="hero-copy">
            <span className="eyebrow">{m.landing.eyebrow}</span>
            <h1>
              {m.landing.title1}
              <br />
              <span className="accent">{m.landing.title2}</span>
            </h1>
            <p className="hero-lead">{m.landing.lead}</p>
            <div className="hero-actions">
              <Link className="btn btn-primary" href="/login">
                {m.landing.ctaPrimary}
                <Forward locale={locale} />
              </Link>
              <a className="btn btn-ghost" href="https://wa.me/201036828698" target="_blank" rel="noopener">
                <MessageCircle size={17} />
                {m.landing.ctaSecondary}
              </a>
            </div>
            <div className="hero-proof">
              <BadgeCheck size={16} />
              {m.landing.proof}
            </div>
            <p className="hero-lead" style={{ fontSize: 13.5, opacity: 0.85, marginTop: 10 }}>
              {m.landing.iotNote}
            </p>
          </div>

          <div className="lead-visual" aria-hidden>
            <div className="ghost-card" />
            <div className="lead-card">
              <div className="lead-card-head">
                <span className="lead-card-live">
                  <span className="live-dot" />
                  {m.landing.cardLabel}
                </span>
                <span>{m.landing.cardTime}</span>
              </div>
              <div className="lead-card-name">
                <span className="avatar">م</span>
                <span>
                  <b>محمد أحمد</b>
                  <span className="mono" dir="ltr">
                    0101 234 5678
                  </span>
                </span>
              </div>
              <div className="lead-card-row">
                <span>{m.landing.cardPartner}</span>
                <b>أحمد سيد · AHMED-K2Q4</b>
              </div>
              <div className="lead-card-row">
                <span>WhatsApp</span>
                <b style={{ color: 'var(--green)' }}>✓ {m.landing.cardSaved}</b>
              </div>
              <div className="lead-card-foot">
                <Sparkles size={14} />
                Archai Solutions
              </div>
            </div>
          </div>
        </section>

        <section className="section">
          <div className="wrap">
            <div className="section-head">
              <span className="eyebrow">{m.landing.stepsTitle}</span>
              <h2>{m.landing.stepsTitle}</h2>
              <p>{m.landing.stepsSub}</p>
            </div>
            <div className="steps">
              <article className="card step">
                <span className="step-num">01</span>
                <Link2 size={20} color="var(--violet)" />
                <h3>{m.landing.step1Title}</h3>
                <p>{m.landing.step1Body}</p>
              </article>
              <article className="card step">
                <span className="step-num">02</span>
                <Send size={20} color="var(--violet)" />
                <h3>{m.landing.step2Title}</h3>
                <p>{m.landing.step2Body}</p>
              </article>
              <article className="card step">
                <span className="step-num">03</span>
                <MessageCircle size={20} color="var(--violet)" />
                <h3>{m.landing.step3Title}</h3>
                <p>{m.landing.step3Body}</p>
              </article>
            </div>
          </div>
        </section>

        <section className="section">
          <div className="wrap">
            <div className="section-head">
              <span className="eyebrow">Archai</span>
              <h2>{m.landing.servicesTitle}</h2>
            </div>
            <div className="services">
              {m.landing.services.map((service) => (
                <span className="chip" key={service}>
                  {service}
                </span>
              ))}
            </div>
          </div>
        </section>
      </main>

      <footer className="wrap pub-footer">
        <span>{m.landing.footer}</span>
        <span className="mono">{m.landing.footerNote}</span>
      </footer>
    </div>
  );
}
