/**
 * ממשק כללי: Header מתכווץ, פס התקדמות, חזרה למעלה, חשיפה בגלילה,
 * כותרת לשונית דיסקרטית, גלילה לכרטיסיות ובחירת מקטע.
 */
import { $, $$, config, isSegment, reducedMotion } from './config';
import { setSegment } from './segment';
import { track } from './analytics';

export function initHeader() {
  const header = $('#header');
  const bar = $('.progress', header ?? document);
  const toTop = $('[data-to-top]');
  let ticking = false;

  const update = () => {
    ticking = false;
    const h = document.documentElement;
    const y = h.scrollTop;
    const max = h.scrollHeight - innerHeight;
    const p = max > 0 ? Math.min(1, y / max) : 0;
    header?.classList.toggle('is-compact', y > 24);
    bar?.style.setProperty('--progress', p.toFixed(4));
    toTop?.classList.toggle('is-visible', p >= 0.5);
  };
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
  addEventListener('resize', update, { passive: true });
  update();

  toTop?.addEventListener('click', () => {
    scrollTo({ top: 0, behavior: reducedMotion() ? 'auto' : 'smooth' });
    ($('.logo') as HTMLElement | null)?.focus({ preventScroll: true });
  });
}

export function initReveal() {
  const items = $$('.reveal');
  if (!('IntersectionObserver' in window) || reducedMotion()) {
    items.forEach((el) => el.classList.add('is-in'));
    return;
  }
  const io = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      if (en.isIntersecting) {
        en.target.classList.add('is-in');
        io.unobserve(en.target);
      }
    });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.05 });
  items.forEach((el) => io.observe(el));
}

export function initDiscreetTitle() {
  const original = document.title;
  const quiet = config().discreetTitle;
  document.addEventListener('visibilitychange', () => {
    document.title = document.visibilityState === 'hidden' ? quiet : original;
  });
}

const samePage = (url: URL) =>
  url.pathname.replace(/\/index(\.html)?$/, '/') === location.pathname.replace(/\/index(\.html)?$/, '/');

/** כל אלמנט עם data-segment-pick שומר את המקטע; data-scroll-card גולל לכרטיסייה */
export function initSegmentPickers() {
  document.addEventListener('click', (e) => {
    const el = (e.target as Element).closest<HTMLElement>('[data-segment-pick]');
    if (!el) return;
    const s = el.dataset.segmentPick;
    if (isSegment(s)) {
      setSegment(s);
      track('path_click', { label: s });
    }
    const cardId = el.dataset.scrollCard;
    if (cardId) {
      const card = document.getElementById(`path-${cardId}`);
      if (card) {
        e.preventDefault();
        card.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth', block: 'start' });
        $$('.card').forEach((c) => c.classList.toggle('is-selected', c === card));
        history.replaceState(null, '', `#path-${cardId}`);
        setTimeout(() => card.querySelector<HTMLElement>('[data-claim-btn]')?.focus({ preventScroll: true }), reducedMotion() ? 0 : 600);
      }
    }
  });

  // גלילה חלקה לעוגנים פנימיים בדף הנוכחי
  document.addEventListener('click', (e) => {
    const a = (e.target as Element).closest<HTMLAnchorElement>('a[href*="#"]');
    if (!a || a.hasAttribute('data-scroll-card') || e.defaultPrevented) return;
    const url = new URL(a.href, location.href);
    if (!samePage(url) || !url.hash || url.hash === '#') return;
    const target = document.getElementById(decodeURIComponent(url.hash.slice(1)));
    if (!target) return;
    e.preventDefault();
    target.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth', block: 'start' });
    history.pushState(null, '', url.hash);
    if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
    setTimeout(() => target.focus({ preventScroll: true }), reducedMotion() ? 0 : 500);
  });
}
