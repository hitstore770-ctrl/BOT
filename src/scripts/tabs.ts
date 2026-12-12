/**
 * טאבים נגישים (ARIA tablist, ניווט חצים ב-RTL) + אקורדיון עם סגירה אוטומטית.
 */
import { $$, isSegment } from './config';
import { getSegment, onSegmentChange } from './segment';
import { track } from './analytics';

function wireTablist(list: HTMLElement, onSelect: (tab: HTMLElement) => void) {
  const tabs = $$<HTMLElement>('[role="tab"]', list);
  const select = (tab: HTMLElement, focus = false) => {
    tabs.forEach((t) => {
      const on = t === tab;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
    });
    if (focus) tab.focus();
    onSelect(tab);
  };
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => select(t));
    t.addEventListener('keydown', (e) => {
      // ב-RTL: חץ שמאלה = הבא, חץ ימינה = הקודם
      let n = -1;
      if (e.key === 'ArrowLeft') n = (i + 1) % tabs.length;
      else if (e.key === 'ArrowRight') n = (i - 1 + tabs.length) % tabs.length;
      else if (e.key === 'Home') n = 0;
      else if (e.key === 'End') n = tabs.length - 1;
      if (n >= 0) {
        e.preventDefault();
        select(tabs[n], true);
      }
    });
  });
  return { select, tabs };
}

export function initTestimonials() {
  const list = document.querySelector<HTMLElement>('[data-tabs="testimonials"]');
  const panel = document.getElementById('testimonials-panel');
  if (!list || !panel) return;
  const items = $$<HTMLElement>('.quote', panel);
  wireTablist(list, (tab) => {
    const f = tab.dataset.filter;
    items.forEach((it) => (it.hidden = f !== 'all' && it.dataset.segment !== f));
    items.forEach((it) => it.classList.add('is-in'));
    panel.setAttribute('aria-labelledby', tab.id);
  });
}

export function initFaq() {
  const list = document.querySelector<HTMLElement>('[data-tabs="faq"]');
  if (!list) return;
  const { select, tabs } = wireTablist(list, (tab) => {
    const id = tab.dataset.panel;
    $$<HTMLElement>('.faq__panel').forEach((p) => (p.hidden = p.id !== `fp-${id}`));
  });

  // סנכרון אוטומטי עם user_segment
  const sync = (s: string | null) => {
    if (!isSegment(s)) return;
    const t = tabs.find((x) => x.dataset.panel === s);
    if (t && t.getAttribute('aria-selected') !== 'true') select(t);
  };
  sync(getSegment());
  onSegmentChange(sync);
}

/** אקורדיון: פתיחת שאלה סוגרת את הקודמת */
export function initAccordions() {
  $$<HTMLElement>('[data-accordion]').forEach((acc) => {
    const btns = $$<HTMLButtonElement>('.acc__btn', acc);
    btns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const open = btn.getAttribute('aria-expanded') !== 'true';
        btns.forEach((b) => {
          const on = b === btn && open;
          b.setAttribute('aria-expanded', String(on));
          b.closest('.acc__item')?.classList.toggle('is-open', on);
        });
        if (open) track('faq_open', { label: btn.id });
      });
    });
  });
}
