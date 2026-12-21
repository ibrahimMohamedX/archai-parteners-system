import { LogOut } from 'lucide-react';
import { Brand } from '@/components/brand';
import { SidebarNav, type NavItem } from '@/components/dashboard-nav';
import { LangToggle, ThemeToggle } from '@/components/toggles';
import { logoutAction } from '@/app/actions/auth';
import { requireUser } from '@/lib/auth';
import { getMessages } from '@/lib/i18n-server';
import { getTheme } from '@/lib/theme';
import { initials } from '@/lib/format';

export const dynamic = 'force-dynamic';

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  const { locale, m } = await getMessages();
  const theme = await getTheme();
  const isAdmin = user.role === 'admin';

  const items: NavItem[] = [
    { href: '/dashboard', label: m.dash.overview, icon: 'overview' },
    { href: '/dashboard/leads', label: m.dash.leads, icon: 'leads' },
    { href: '/dashboard/projects', label: m.dash.projects, icon: 'projects' },
    { href: '/dashboard/profile', label: m.profile.title, icon: 'profile' },
    ...(isAdmin
      ? ([
          { href: '/dashboard/partners', label: m.dash.partners, icon: 'partners' },
          { href: '/dashboard/admins', label: m.admins.title, icon: 'team' },
          { href: '/dashboard/applications', label: m.apply.titleAdmin, icon: 'team' },
          { href: '/dashboard/duplicates', label: m.dupes.title, icon: 'shield' },
          { href: '/dashboard/team', label: m.dash.team, icon: 'team' },
          { href: '/dashboard/settings', label: m.dash.settings, icon: 'settings' },
        ] as NavItem[])
      : []),
  ];

  const themeLabels =
    locale === 'ar' ? { light: 'فاتح', dark: 'داكن', system: 'النظام' } : { light: 'Light', dark: 'Dark', system: 'System' };

  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="side-brand">
          <Brand sub={m.brand.sub} />
        </div>
        <span className="side-label">{m.dash.workspace}</span>
        <SidebarNav items={items} moreLabel={m.dash.more} closeLabel={m.common.close} />
        <div className="side-bottom">
          <div className="user-chip">
            <span className="avatar" style={{ width: 32, height: 32, borderRadius: 9, fontSize: 12 }}>
              {initials(user.name)}
            </span>
            <div>
              <b>{user.name}</b>
              <small>{isAdmin ? m.dash.adminRole : m.dash.partnerRole}</small>
            </div>
          </div>
          <form action={logoutAction}>
            <button type="submit" className="nav-item" style={{ width: '100%', background: 'transparent', cursor: 'pointer' }}>
              <LogOut size={18} />
              {m.dash.logout}
            </button>
          </form>
        </div>
      </aside>

      <div className="main">
        <header className="topbar">
          <div className="crumbs">
            <span>{m.dash.workspace}</span>
            <span>/</span>
            <b>{isAdmin ? m.dash.adminRole : m.dash.partnerRole}</b>
          </div>
          <div className="top-actions">
            <LangToggle current={locale} labels={{ ar: 'عربي', en: 'EN' }} />
            <ThemeToggle current={theme} labels={themeLabels} />
          </div>
        </header>
        <main className="content">{children}</main>
      </div>
    </div>
  );
}
