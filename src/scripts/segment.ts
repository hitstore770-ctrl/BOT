/**
 * מאפיין קהל: user_segment, ?stage=, UTM, ביקורים חוזרים ו-freebie_claimed.
 */
import * as cookies from '../lib/cookieManager';
import type { Segment } from '../config/contentConfig';
import { isSegment } from './config';

type Listener = (s: Segment) => void;
const listeners: Listener[] = [];

export function getSegment(): Segment | null {
  const v = cookies.get('user_segment');
  return isSegment(v) ? v : null;
}

export function setSegment(s: Segment) {
  if (!isSegment(s)) return;
  cookies.set('user_segment', s);
  listeners.forEach((fn) => fn(s));
}

export function onSegmentChange(fn: Listener) {
  listeners.push(fn);
}

/** ?stage=kalla / shidduchim / coaching30 (וגם coaching) */
export function readStageParam() {
  const p = new URLSearchParams(location.search).get('stage');
  if (!p) return;
  const s = p === 'coaching' ? 'coaching30' : p;
  if (isSegment(s)) setSegment(s);
}

export interface UtmData { utm_source?: string; utm_medium?: string; utm_campaign?: string; referrer?: string; landing?: string }

export function captureUtm() {
  const q = new URLSearchParams(location.search);
  const fresh: UtmData = {};
  (['utm_source', 'utm_medium', 'utm_campaign'] as const).forEach((k) => {
    const v = q.get(k);
    if (v) fresh[k] = v.slice(0, 100);
  });
  const ref = document.referrer && !document.referrer.startsWith(location.origin) ? document.referrer.slice(0, 200) : '';
  const existing = cookies.get<UtmData>('utm_data');
  // קמפיין חדש דורס; אחרת נשמר המגע הראשון
  if (fresh.utm_source || fresh.utm_campaign) {
    cookies.set('utm_data', { ...fresh, referrer: ref || existing?.referrer || '', landing: location.pathname });
  } else if (!existing && ref) {
    cookies.set('utm_data', { referrer: ref, landing: location.pathname });
  }
}

export function getUtm(): UtmData {
  return cookies.get<UtmData>('utm_data') || {};
}

/** ספירת ביקור — פעם אחת לכל סשן */
export function countVisit(): number {
  const already = cookies.local.session.get('visit_counted');
  let n = Number(cookies.get('visit_count') || 0);
  if (!already) {
    n += 1;
    cookies.set('visit_count', String(n));
    cookies.local.session.set('visit_counted', '1');
  }
  return n;
}

export function getClaimed(): Segment[] {
  const v = cookies.get<Segment[]>('freebie_claimed');
  return Array.isArray(v) ? v.filter(isSegment) : [];
}

export function addClaimed(s: Segment) {
  const list = new Set(getClaimed());
  list.add(s);
  cookies.set('freebie_claimed', [...list]);
}
