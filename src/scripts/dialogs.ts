/**
 * מודלים מבוססי <dialog> (inert לרקע, לכידת פוקוס ו-Escape מובנים בדפדפן),
 * ומגירת התפריט במובייל.
 */
import { $, $$, reducedMotion } from './config';

let lastTrigger: HTMLElement | null = null;

export function openDialog(id: string, trigger?: HTMLElement | null) {
  const d = document.getElementById(id) as HTMLDialogElement | null;
  if (!d) return null;
  document.querySelectorAll<HTMLDialogElement>('dialog.modal[open]').forEach((o) => {
    if (o !== d) o.close();
  });
  lastTrigger = trigger ?? (document.activeElement as HTMLElement);
  if (!d.open) d.showModal();
  document.documentElement.style.overflow = 'hidden';
  return d;
}

export function closeDialog(d: HTMLDialogElement) {
  if (d.open) d.close();
}

export function initDialogs() {
  $$<HTMLDialogElement>('dialog.modal').forEach((d) => {
    d.addEventListener('close', () => {
      if (!document.querySelector('dialog[open]')) document.documentElement.style.overflow = '';
      if (lastTrigger && document.contains(lastTrigger)) lastTrigger.focus({ preventScroll: true });
      lastTrigger = null;
    });
    // לחיצה על הרקע סוגרת
    d.addEventListener('click', (e) => {
      if (e.target === d) closeDialog(d);
    });
  });

  document.addEventListener('click', (e) => {
    const t = e.target as Element;
    const opener = t.closest<HTMLElement>('[data-open-dialog]');
    if (opener) {
      e.preventDefault();
      openDialog(opener.dataset.openDialog!, opener);
      return;
    }
    const closer = t.closest<HTMLElement>('[data-close-dialog], [data-close-dialog-link]');
    if (closer) {
      const d = closer.closest('dialog');
      if (d) closeDialog(d as HTMLDialogElement);
    }
  });
}

export function initDrawer() {
  const drawer = $('#drawer') as HTMLDialogElement | null;
  const openBtn = $('[data-drawer-open]');
  if (!drawer || !openBtn) return;

  const close = () => {
    if (!drawer.open) return;
    if (reducedMotion()) {
      drawer.close();
      return;
    }
    drawer.classList.add('is-closing');
    setTimeout(() => {
      drawer.classList.remove('is-closing');
      drawer.close();
    }, 260);
  };

  openBtn.addEventListener('click', () => {
    drawer.showModal();
    openBtn.setAttribute('aria-expanded', 'true');
    document.documentElement.style.overflow = 'hidden';
  });
  drawer.addEventListener('close', () => {
    openBtn.setAttribute('aria-expanded', 'false');
    document.documentElement.style.overflow = '';
    openBtn.focus({ preventScroll: true });
  });
  drawer.addEventListener('cancel', (e) => {
    e.preventDefault();
    close();
  });
  drawer.addEventListener('click', (e) => {
    const t = e.target as Element;
    if (t === drawer || t.closest('[data-drawer-close], [data-drawer-close-link]')) close();
  });
  matchMedia('(min-width: 1080px)').addEventListener('change', (m) => {
    if (m.matches && drawer.open) drawer.close();
  });
}
