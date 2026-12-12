/**
 * cookieManager — מנוע עוגיות First-Party עצמאי, ללא ספריות.
 *
 * עקרונות:
 * 1. כל עוגייה רשומה ב-REGISTRY עם תוקף וקטגוריה.
 * 2. עוגיות שאינן הכרחיות נשמרות לצמיתות רק אחרי הסכמה ("all").
 *    עד אז הן נשמרות ב-sessionStorage בלבד (נמחקות בסגירת הדפדפן).
 * 3. אם עוגיות חסומות (גלישה בסתר, דפדפן פנימי של וואטסאפ/אינסטגרם),
 *    יש נפילה מדורגת: localStorage (עם תוקף) → sessionStorage → זיכרון.
 */

export type CookieCategory = 'essential' | 'functional' | 'analytics' | 'marketing';
export type ConsentValue = 'all' | 'essential';

interface CookieDef {
  days: number;
  category: CookieCategory;
  json?: boolean;
}

export const REGISTRY = {
  gender_verified: { days: 30, category: 'essential' },
  access_denied: { days: 1, category: 'essential' },
  cookie_consent: { days: 180, category: 'essential' },
  a11y_prefs: { days: 180, category: 'essential', json: true },
  user_segment: { days: 90, category: 'functional' },
  freebie_claimed: { days: 90, category: 'functional', json: true },
  audio_progress: { days: 7, category: 'functional', json: true },
  visit_count: { days: 90, category: 'analytics' },
  utm_data: { days: 30, category: 'marketing', json: true },
} satisfies Record<string, CookieDef>;

export type CookieName = keyof typeof REGISTRY;

const LS_PREFIX = 'sd_';
const memory = new Map<string, string>();

/* ---------------- זיהוי יכולות ---------------- */

let cookiesWork: boolean | null = null;
function canUseCookies(): boolean {
  if (cookiesWork !== null) return cookiesWork;
  try {
    if (!navigator.cookieEnabled) return (cookiesWork = false);
    document.cookie = 'sd_test=1; path=/; SameSite=Lax';
    cookiesWork = document.cookie.includes('sd_test=1');
    document.cookie = 'sd_test=; path=/; max-age=0; SameSite=Lax';
  } catch {
    cookiesWork = false;
  }
  return cookiesWork;
}

function storage(kind: 'local' | 'session'): Storage | null {
  try {
    const s = kind === 'local' ? window.localStorage : window.sessionStorage;
    const k = '__sd_probe';
    s.setItem(k, '1');
    s.removeItem(k);
    return s;
  } catch {
    return null;
  }
}

/* ---------------- שכבת עוגייה גולמית ---------------- */

function readRawCookie(name: string): string | null {
  const parts = document.cookie ? document.cookie.split('; ') : [];
  for (const part of parts) {
    const i = part.indexOf('=');
    if (part.slice(0, i) === name) {
      try {
        return decodeURIComponent(part.slice(i + 1));
      } catch {
        return null;
      }
    }
  }
  return null;
}

function writeRawCookie(name: string, value: string, days: number) {
  const secure = location.protocol === 'https:' ? '; Secure' : '';
  const maxAge = Math.round(days * 86400);
  document.cookie = `${name}=${encodeURIComponent(value)}; path=/; max-age=${maxAge}; SameSite=Lax${secure}`;
}

function deleteRawCookie(name: string) {
  document.cookie = `${name}=; path=/; max-age=0; SameSite=Lax`;
}

/* ---------------- שכבת אחסון חלופית ---------------- */

function readFallback(name: string): string | null {
  const ls = storage('local');
  if (ls) {
    const raw = ls.getItem(LS_PREFIX + name);
    if (raw) {
      try {
        const { v, exp } = JSON.parse(raw) as { v: string; exp: number };
        if (Date.now() < exp) return v;
        ls.removeItem(LS_PREFIX + name);
      } catch {
        /* ערך פגום */
      }
    }
  }
  const ss = storage('session');
  const sv = ss?.getItem(LS_PREFIX + name);
  if (sv != null) return sv;
  return memory.get(name) ?? null;
}

function writeFallback(name: string, value: string, days: number, persistent: boolean) {
  if (persistent) {
    const ls = storage('local');
    if (ls) {
      ls.setItem(LS_PREFIX + name, JSON.stringify({ v: value, exp: Date.now() + days * 86400000 }));
      return;
    }
  }
  const ss = storage('session');
  if (ss) {
    ss.setItem(LS_PREFIX + name, value);
    return;
  }
  memory.set(name, value);
}

function deleteFallback(name: string) {
  storage('local')?.removeItem(LS_PREFIX + name);
  storage('session')?.removeItem(LS_PREFIX + name);
  memory.delete(name);
}

/* ---------------- הסכמה ---------------- */

export function getConsent(): ConsentValue | null {
  const v = readRawCookie('cookie_consent') ?? readFallback('cookie_consent');
  return v === 'all' || v === 'essential' ? v : null;
}

function isPersistAllowed(category: CookieCategory): boolean {
  if (category === 'essential') return true;
  return getConsent() === 'all';
}

/* ---------------- API ציבורי ---------------- */

export function get<T = string>(name: CookieName): T | null {
  const def: CookieDef = REGISTRY[name];
  const raw = (canUseCookies() ? readRawCookie(name) : null) ?? readFallback(name);
  if (raw == null) return null;
  if (!def.json) return raw as unknown as T;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export function set(name: CookieName, value: unknown): void {
  const def: CookieDef = REGISTRY[name];
  const str = def.json ? JSON.stringify(value) : String(value);
  const persist = isPersistAllowed(def.category);

  if (persist && canUseCookies()) {
    writeRawCookie(name, str, def.days);
    if (readRawCookie(name) === str) {
      deleteFallback(name);
      return;
    }
  }
  // עוגיות חסומות, או שאין הסכמה לשמירה קבועה
  writeFallback(name, str, def.days, persist);
}

export function remove(name: CookieName): void {
  deleteRawCookie(name);
  deleteFallback(name);
}

export function has(name: CookieName): boolean {
  return get(name) != null;
}

/** קביעת הסכמה. ב-"all" ערכים שנשמרו זמנית בסשן עוברים לעוגיות קבועות */
export function setConsent(value: ConsentValue): void {
  set('cookie_consent', value);
  if (value !== 'all') return;
  (Object.keys(REGISTRY) as CookieName[]).forEach((name) => {
    const def: CookieDef = REGISTRY[name];
    if (def.category === 'essential') return;
    const ss = storage('session');
    const sv = ss?.getItem(LS_PREFIX + name) ?? memory.get(name);
    if (sv != null && canUseCookies()) {
      writeRawCookie(name, sv, def.days);
      deleteFallback(name);
    }
  });
}

/** איפוס מלא — כל העוגיות, האחסון המקומי וטיוטות הטפסים */
export function resetAll(): void {
  (Object.keys(REGISTRY) as CookieName[]).forEach(remove);
  const ls = storage('local');
  const ss = storage('session');
  [ls, ss].forEach((s) => {
    if (!s) return;
    Object.keys(s)
      .filter((k) => k.startsWith(LS_PREFIX))
      .forEach((k) => s.removeItem(k));
  });
  memory.clear();
}

/** עוגיית התחברות שנקבעת על ידי השרת (HttpOnly לא נקראת כאן; זו עוגיית סימון) */
export function isMember(): boolean {
  return readRawCookie('auth_session') != null;
}

/* ---------------- טיוטות טפסים ---------------- */

export const drafts = {
  save(formId: string, data: Record<string, string>) {
    const s = storage('local') ?? storage('session');
    s?.setItem(`${LS_PREFIX}draft_${formId}`, JSON.stringify({ data, t: Date.now() }));
  },
  load(formId: string): Record<string, string> | null {
    const s = storage('local') ?? storage('session');
    const raw = s?.getItem(`${LS_PREFIX}draft_${formId}`);
    if (!raw) return null;
    try {
      const { data, t } = JSON.parse(raw);
      // טיוטה נשמרת עד 14 יום
      if (Date.now() - t > 14 * 86400000) return null;
      return data;
    } catch {
      return null;
    }
  },
  clear(formId: string) {
    storage('local')?.removeItem(`${LS_PREFIX}draft_${formId}`);
    storage('session')?.removeItem(`${LS_PREFIX}draft_${formId}`);
  },
};

/* ---------------- אחסון כללי קטן (מפתחות פנימיים שאינם עוגיות) ---------------- */

export const local = {
  get(key: string): string | null {
    return (storage('local') ?? storage('session'))?.getItem(LS_PREFIX + key) ?? null;
  },
  set(key: string, value: string) {
    (storage('local') ?? storage('session'))?.setItem(LS_PREFIX + key, value);
  },
  session: {
    get(key: string) {
      return storage('session')?.getItem(LS_PREFIX + key) ?? null;
    },
    set(key: string, value: string) {
      storage('session')?.setItem(LS_PREFIX + key, value);
    },
  },
};
