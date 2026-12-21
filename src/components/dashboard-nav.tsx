'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { BriefcaseBusiness, CopyCheck, FolderKanban, LayoutDashboard, Settings, ShieldCheck, UserCircle, Users } from 'lucide-react';

const icons = {
  overview: LayoutDashboard,
  leads: Users,
  partners: BriefcaseBusiness,
  team: ShieldCheck,
  projects: FolderKanban,
  settings: Settings,
  profile: UserCircle,
  shield: CopyCheck,
} as const;

export type NavItem = { href: string; label: string; icon: keyof typeof icons };

export function SidebarNav({ items }: { items: NavItem[] }) {
  const pathname = usePathname();

  return (
    <nav className="nav">
      {items.map(({ href, label, icon }) => {
        const Icon = icons[icon];
        const active = href === '/dashboard' ? pathname === '/dashboard' : pathname.startsWith(href);
        return (
          <Link key={href} href={href} className={`nav-item${active ? ' active' : ''}`}>
            <Icon size={18} />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
