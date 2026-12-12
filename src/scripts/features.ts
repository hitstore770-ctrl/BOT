/**
 * תכונות נוספות: שאלון מיקוד, הסכמת עוגיות, תפריט נגישות, קישורי וואטסאפ דינמיים,
 * Nudges (ביקור שלישי, Exit-Intent), יומן (ICS/Google), Live Config ו-PWA.
 */
import * as cookies from '../lib/cookieManager';
import type { Segment } from '../config/contentConfig';
import { $, $$, config, isSegment } from './config';
import { countVisit, getClaimed, getSegment, onSegmentChange, setSegment } from './segment';
import { openDialog } from './dialogs';
import { flush, track } from './analytics';

/* ---------------- שאלון מיקוד (3 שאלות) ---------------- */

export function initQuiz() {
  const d = document.getElementById('quiz-dialog') as HTMLDialogElement | null;
  if (!d) return;
  const steps = $$<HTMLFieldSetElement>('.quiz__step', d);
  const bars = $$('.quiz__progress span', d);
  const result = $('[data-quiz-result]', d)!;
  let answers: Partial<Record<Segment, number>>[] = [];

  const show = (i: number) => {
    steps.forEach((s, j) => (s.hidden = j !== i));
    bars.forEach((b, j) => b.classList.toggle('is-done', j < i || i === -1));
    result.hidden = i !== -1;
    if (i >= 0) steps[i].querySelector<HTMLButtonElement>('.quiz__opt')?.focus();
  };
  const reset = () => {
    answers = [];
    show(0);
  };

  d.addEventListener('close', reset);
  steps.forEach((step, i) => {
    $$<HTMLButtonElement>('.quiz__opt', step).forEach((opt) =>
      opt.addEventListener('click', () => {
        answers[i] = JSON.parse(opt.dataset.score || '{}');
        if (i < steps.length - 1) return show(i + 1);
        // חישוב
        const total: Record<Segment, number> = { shidduchim: 0, kalla: 0, coaching30: 0 };
        answers.forEach((a) => Object.entries(a).forEach(([k, v]) => (total[k as Segment] += v || 0)));
        const winner = (Object.keys(total) as Segment[]).sort((a, b) => total[b] - total[a])[0];
        setSegment(winner);
        track('quiz_complete', { label: winner });
        $$('[data-result-for]', result).forEach((r) => (r.hidden = r.dataset.resultFor !== winner));
        show(-1);
        result.querySelector<HTMLElement>(`[data-result-for="${winner}"] h3`)?.focus();
      }),
    );
  });
  $$('[data-quiz-back]', d).forEach((b) =>
    b.addEventListener('click', () => {
      const i = steps.findIndex((s) => !s.hidden);
      if (i > 0) show(i - 1);
    }),
  );
  $('[data-quiz-restart]', d)?.addEventListener('click', reset);
}

/* ---------------- באנר עוגיות (רק אחרי השער) ---------------- */

export function initConsent() {
  const banner = document.getElementById('consent');
  if (!banner) return;
  if (cookies.getConsent()) return;
  banner.hidden = false;
  document.documentElement.classList.add('consent-open');
  requestAnimationFrame(() => banner.classList.add('is-visible'));
  banner.querySelectorAll<HTMLButtonElement>('[data-consent]').forEach((b) =>
    b.addEventListener('click', () => {
      const v = b.dataset.consent === 'all' ? 'all' : 'essential';
      cookies.setConsent(v);
      track('consent', { label: v });
      if (v === 'all') flush();
      banner.classList.remove('is-visible');
      document.documentElement.classList.remove('consent-open');
      setTimeout(() => (banner.hidden = true), 300);
    }),
  );
}

export function initCookieReset() {
  $$('[data-reset-cookies]').forEach((b) =>
    b.addEventListener('click', () => {
      cookies.resetAll();
      location.reload();
    }),
  );
}

/* ---------------- תפריט נגישות מובנה ---------------- */

interface A11y { size: string; contrast: boolean; motion: boolean; links: boolean; readable: boolean }
const A11Y_DEFAULT: A11y = { size: '1', contrast: false, motion: false, links: false, readable: false };

export function initA11yMenu() {
  const html = document.documentElement;
  let prefs: A11y = { ...A11Y_DEFAULT, ...(cookies.get<A11y>('a11y_prefs') || {}) };

  const apply = () => {
    if (prefs.size === '1') html.removeAttribute('data-text-size');
    else html.setAttribute('data-text-size', prefs.size);
    html.classList.toggle('a11y-contrast', prefs.contrast);
    html.classList.toggle('a11y-no-motion', prefs.motion);
    html.classList.toggle('a11y-links', prefs.links);
    html.classList.toggle('a11y-readable', prefs.readable);
    $$<HTMLButtonElement>('[data-a11y-size]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.a11ySize === prefs.size)));
    $$<HTMLButtonElement>('[data-a11y-toggle]').forEach((b) =>
      b.setAttribute('aria-checked', String(prefs[b.dataset.a11yToggle as keyof Omit<A11y, 'size'>])),
    );
  };
  const save = () => {
    cookies.set('a11y_prefs', prefs);
    apply();
  };

  $$<HTMLButtonElement>('[data-a11y-size]').forEach((b) => b.addEventListener('click', () => { prefs.size = b.dataset.a11ySize!; save(); }));
  $$<HTMLButtonElement>('[data-a11y-toggle]').forEach((b) =>
    b.addEventListener('click', () => {
      const k = b.dataset.a11yToggle as keyof Omit<A11y, 'size'>;
      prefs[k] = !prefs[k];
      save();
    }),
  );
  $('[data-a11y-reset]')?.addEventListener('click', () => {
    prefs = { ...A11Y_DEFAULT };
    cookies.remove('a11y_prefs');
    apply();
  });
  apply();
}

/* ---------------- וואטסאפ מותאם לקהל ---------------- */

export function initWhatsapp() {
  const cfg = config();
  const update = (s: Segment | null) => {
    const text = s ? cfg.tracks[s].whatsappText : cfg.whatsappDefault;
    const href = `https://wa.me/${cfg.whatsappNumber}?text=${encodeURIComponent(text)}`;
    $$<HTMLAnchorElement>('[data-wa-dynamic]').forEach((a) => (a.href = href));
  };
  update(getSegment());
  onSegmentChange(update);
}

/* ---------------- Nudges ---------------- */

export function initVisitNudge() {
  const cfg = config();
  const n = countVisit();
  if (!cfg.admin.visitNudge?.enabled) return;
  const registered = getClaimed().length > 0 || cookies.isMember();
  if (n !== cfg.admin.visitNudge.onVisit || registered) return;
  if (cookies.local.get('visit_nudge_done')) return;
  const toast = document.getElementById('visit-nudge');
  if (!toast) return;
  setTimeout(() => {
    if (!cookies.getConsent()) return; // לא מעל באנר העוגיות
    toast.hidden = false;
    track('visit_nudge_shown');
    cookies.local.set('visit_nudge_done', '1');
  }, 12000);
  toast.addEventListener('click', (e) => {
    if ((e.target as Element).closest('[data-dismiss-nudge], a')) toast.hidden = true;
  });
}

export function initExitIntent() {
  const cfg = config().admin.exitIntent;
  if (!cfg?.enabled) return;
  const desktop = matchMedia('(pointer: fine) and (min-width: 1024px)').matches;
  if (!desktop) return;
  const last = Number(cookies.local.get('exit_intent_at') || 0);
  if (Date.now() - last < cfg.everyDays * 86400000) return;
  if (getClaimed().length) return;
  let armed = false;
  setTimeout(() => (armed = true), 8000);
  const handler = (e: MouseEvent) => {
    if (!armed || e.clientY > 8 || e.relatedTarget) return;
    if (document.querySelector('dialog[open]')) return;
    document.removeEventListener('mouseout', handler);
    cookies.local.set('exit_intent_at', String(Date.now()));
    openDialog('exit-dialog');
    track('exit_intent_shown');
  };
  document.addEventListener('mouseout', handler);
}

/* ---------------- יומן: Google Calendar + ICS ---------------- */

const icsDate = (d: Date) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');

export function initCalendar() {
  const el = document.querySelector<HTMLElement>('[data-zoom]');
  if (!el) return;
  const start = new Date(el.dataset.start!);
  const end = new Date(start.getTime() + Number(el.dataset.duration || 60) * 60000);
  const title = el.dataset.title || '';
  const details = el.dataset.details || '';
  const g = el.querySelector<HTMLAnchorElement>('[data-gcal]');
  if (g) {
    const p = new URLSearchParams({ action: 'TEMPLATE', text: title, dates: `${icsDate(start)}/${icsDate(end)}`, details, ctz: 'Asia/Jerusalem' });
    g.href = `https://calendar.google.com/calendar/render?${p}`;
  }
  el.querySelector<HTMLAnchorElement>('[data-ics]')?.addEventListener('click', (e) => {
    e.preventDefault();
    const esc = (s: string) => s.replace(/[,;\\]/g, (m) => `\\${m}`).replace(/\n/g, '\\n');
    const ics = [
      'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//shoshi-dini//zoom//HE', 'CALSCALE:GREGORIAN', 'BEGIN:VEVENT',
      `UID:${start.getTime()}@${location.hostname}`, `DTSTAMP:${icsDate(new Date())}`, `DTSTART:${icsDate(start)}`, `DTEND:${icsDate(end)}`,
      `SUMMARY:${esc(title)}`, `DESCRIPTION:${esc(details)}`, 'LOCATION:Zoom',
      'BEGIN:VALARM', 'TRIGGER:-PT30M', 'ACTION:DISPLAY', `DESCRIPTION:${esc(title)}`, 'END:VALARM',
      'END:VEVENT', 'END:VCALENDAR',
    ].join('\r\n');
    const url = URL.createObjectURL(new Blob([ics], { type: 'text/calendar;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = 'zoom-meeting.ics';
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    track('ics_download');
  });
}

/* ---------------- Live Config (Firebase / CMS) ---------------- */

/** JSON חי שדורס הגדרות ניהול בלי בנייה מחדש: פס הודעה, זמינות 30+ ורשימת המתנה */
export async function initLiveConfig() {
  const url = config().integrations.liveConfigUrl;
  if (!url) return;
  try {
    const res = await fetch(url, { cache: 'no-store' });
    if (!res.ok) return;
    const live = await res.json();
    if (live.announcement) {
      const bar = document.querySelector<HTMLElement>('[data-live="announcement"]');
      const a = bar?.querySelector('a');
      if (bar && a) {
        bar.hidden = !live.announcement.enabled;
        if (live.announcement.text) a.textContent = live.announcement.text;
        if (live.announcement.href) a.href = live.announcement.href;
      }
    }
    if (live.coachingAvailability) {
      const badge = document.querySelector<HTMLElement>('[data-live="coachingAvailability"]');
      if (badge) {
        badge.hidden = !live.coachingAvailability.enabled;
        if (live.coachingAvailability.text) badge.textContent = live.coachingAvailability.text;
      }
    }
    if (live.waitlist) {
      Object.entries(live.waitlist as Record<string, boolean>).forEach(([seg, on]) => {
        if (!isSegment(seg) || !on) return;
        const link = document.querySelector<HTMLAnchorElement>(`[data-card="${seg}"] .card__secondary`);
        if (link && live.waitlistText?.[seg]) link.textContent = live.waitlistText[seg];
        link?.setAttribute('data-waitlist', 'true');
      });
    }
  } catch {
    /* שקט: נשארים עם ההגדרות הסטטיות */
  }
}

/* ---------------- PWA ---------------- */

export function initPwa() {
  if (!('serviceWorker' in navigator) || location.hostname === 'localhost') return;
  addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(() => {}));
}
