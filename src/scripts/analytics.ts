/**
 * מנוע Funnel Analytics פנימי (First-Party, ללא צד שלישי).
 * - אירועים נשלחים רק אחרי הסכמה מלאה לעוגיות.
 * - מוני השער (כן/לא) נשלחים אנונימית לחלוטין: ללא מזהה, ללא עוגייה.
 * - ללא endpoint מוגדר: נשמרים מונים מצטברים מקומית לצורכי בדיקה (window.__funnel).
 */
import { getConsent } from '../lib/cookieManager';
import { config } from './config';

export type FunnelEvent =
  | 'gate_yes' | 'gate_no' | 'path_click' | 'peek_open' | 'claim_open' | 'claim_submit' | 'claim_success' | 'pdf_open'
  | 'scroll_depth' | 'audio_play' | 'audio_complete' | 'quiz_open' | 'quiz_complete' | 'whatsapp_click' | 'share_whatsapp'
  | 'faq_open' | 'question_open' | 'question_submit' | 'exit_intent_shown' | 'visit_nudge_shown' | 'hero_cta' | 'returning_click'
  | 'announcement_click' | 'ics_download' | 'consent' | string;

const ANON = new Set(['gate_yes', 'gate_no']);
const queue: object[] = [];
const counters: Record<string, number> = ((window as any).__funnel = (window as any).__funnel || {});

function send(payload: object[]) {
  const url = config().integrations.analyticsEndpoint;
  if (!url || !payload.length) return;
  const body = JSON.stringify({ events: payload });
  try {
    if (navigator.sendBeacon) navigator.sendBeacon(url, new Blob([body], { type: 'application/json' }));
    else fetch(url, { method: 'POST', body, keepalive: true, headers: { 'Content-Type': 'application/json' } }).catch(() => {});
  } catch { /* שקט */ }
}

export function track(event: FunnelEvent, data: Record<string, string | number | boolean> = {}) {
  const key = data.label ? `${event}:${data.label}` : event;
  counters[key] = (counters[key] || 0) + 1;
  const evt = { e: event, ...data, p: location.pathname, t: Date.now() };
  if (ANON.has(event)) {
    send([{ e: event, t: Math.floor(Date.now() / 3600000) }]); // רזולוציית שעה, ללא מזהים
    return;
  }
  if (getConsent() === 'all') {
    queue.push(evt);
    if (queue.length >= 5) flush();
  }
}

export function flush() {
  if (getConsent() !== 'all') { queue.length = 0; return; }
  send(queue.splice(0));
}

export function initAnalytics() {
  addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flush(); });
  addEventListener('pagehide', flush);

  // לחיצות מסומנות
  document.addEventListener('click', (e) => {
    const el = (e.target as Element).closest<HTMLElement>('[data-track-event]');
    if (el) track(el.dataset.trackEvent!, el.dataset.trackLabel ? { label: el.dataset.trackLabel } : {});
  });

  // עומק גלילה
  const marks = [25, 50, 75, 100];
  const hit = new Set<number>();
  addEventListener('scroll', () => {
    const h = document.documentElement;
    const pct = ((h.scrollTop + innerHeight) / h.scrollHeight) * 100;
    marks.forEach((m) => { if (pct >= m - 1 && !hit.has(m)) { hit.add(m); track('scroll_depth', { label: String(m) }); } });
  }, { passive: true });
}
