'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import {
  BriefcaseBusiness,
  CopyCheck,
  FolderKanban,
  LayoutDashboard,
  MoreHorizontal,
  Settings,
  ShieldCheck,
  UserCircle,
  Users,
  X,
} from 'lucide-react';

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

/** On a phone the bar holds four destinations plus a sheet; ten icons never fit. */
const PHONE_SLOTS = 4;

export function SidebarNav({ items, moreLabel, closeLabel }: { items: NavItem[]; moreLabel: string; closeLabel: string }) {
  const pathname = usePathname();
  const [sheet, setSheet] = useState(false);
  const extra = items.slice(PHONE_SLOTS);

  // The sheet is a dialog: Escape closes it and the page behind it does not scroll.
  useEffect(() => {
    if (!sheet) return;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setSheet(false);
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = overflow;
    };
  }, [sheet]);

  const isActive = (href: string) => (href === '/dashboard' ? pathname === '/dashboard' : pathname.startsWith(href));
  const extraActive = extra.some((item) => isActive(item.href));

  const link = (item: NavItem, extraItem = false) => {
    const Icon = icons[item.icon];
    return (
      <Link
        key={item.href}
        href={item.href}
        className={`nav-item${isActive(item.href) ? ' active' : ''}${extraItem ? ' nav-extra' : ''}`}
        onClick={() => setSheet(false)}
      >
        <Icon size={18} />
        {item.label}
      </Link>
    );
  };

  return (
    <>
      <nav className="nav">
        {items.map((item) => link(item, items.indexOf(item) >= PHONE_SLOTS))}
        {extra.length ? (
          <button
            type="button"
            className={`nav-item nav-more${extraActive ? ' active' : ''}`}
            onClick={() => setSheet(true)}
            aria-expanded={sheet}
            aria-haspopup="dialog"
          >
            <MoreHorizontal size={18} />
            {moreLabel}
          </button>
        ) : null}
      </nav>

      {sheet ? (
        <div className="nav-sheet-backdrop" onClick={() => setSheet(false)} role="presentation">
          <div className="nav-sheet" role="dialog" aria-modal="true" aria-label={moreLabel} onClick={(e) => e.stopPropagation()}>
            <div className="nav-sheet-head">
              <b>{moreLabel}</b>
              <button type="button" className="icon-btn" onClick={() => setSheet(false)} aria-label={closeLabel}>
                <X size={16} />
              </button>
            </div>
            {extra.map((item) => link(item))}
          </div>
        </div>
      ) : null}
    </>
  );
}
