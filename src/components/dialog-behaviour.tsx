'use client';

import { useEffect } from 'react';

/**
 * Makes every dialog in the app behave like one, without touching each caller:
 * focus moves inside, Tab stays inside, Escape closes it, and the page behind
 * it stops scrolling while it is open.
 */
export function DialogBehaviour() {
  useEffect(() => {
    let active: HTMLElement | null = null;
    let previous: HTMLElement | null = null;
    let overflow = '';

    const focusables = (panel: HTMLElement | null) =>
      Array.from(
        panel?.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
        ) || []
      ).filter((el) => el.offsetParent !== null);

    const open = (backdrop: HTMLElement) => {
      active = backdrop;
      previous = document.activeElement as HTMLElement | null;
      overflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      const panel = backdrop.querySelector<HTMLElement>('.modal');
      if (panel) {
        if (!panel.hasAttribute('role')) panel.setAttribute('role', 'dialog');
        panel.setAttribute('aria-modal', 'true');
      }
      focusables(panel)[0]?.focus();
    };

    const release = () => {
      if (!active) return;
      document.body.style.overflow = overflow;
      previous?.focus?.();
      active = null;
    };

    const observer = new MutationObserver(() => {
      if (active && !document.body.contains(active)) release();
      if (!active) {
        const backdrop = document.querySelector<HTMLElement>('.modal-backdrop');
        if (backdrop) open(backdrop);
      }
    });
    observer.observe(document.body, { childList: true, subtree: true });

    const onKey = (event: KeyboardEvent) => {
      if (!active) return;
      const panel = active.querySelector<HTMLElement>('.modal');
      if (event.key === 'Escape') {
        event.stopPropagation();
        active.click();
        return;
      }
      if (event.key !== 'Tab' || !panel) return;
      const items = focusables(panel);
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', onKey, true);

    return () => {
      observer.disconnect();
      document.removeEventListener('keydown', onKey, true);
      release();
    };
  }, []);

  return null;
}
