/**
 * מטפל לידים ושאלות — לוגיקה ניידת (Web Fetch API: Request → Response).
 * עובד כ-Netlify Function, Vercel/Cloudflare Edge או Firebase Cloud Function (עם עטיפה דקה).
 *
 * שכבות הגנה: בדיקת Origin, הגבלת גודל, Rate Limiting לפי IP, Honeypot,
 * אימות ונירמול שדות, ניקוי XSS, תיוג CRM לפי מסלול והתראת ליד חדש לשושי ולדיני.
 *
 * משתני סביבה (ראו .env.example):
 *   SITE_URL              — מקור מותר (Origin)
 *   CRM_WEBHOOK_URL       — יעד הליד (CRM / Make / Zapier / Firebase Function / Firestore proxy)
 *   NOTIFY_WEBHOOK_URL    — התראה לשושי ודיני (וואטסאפ/מייל דרך שירות אוטומציה)
 *   EMAIL_WEBHOOK_URL     — שליחת החוברת במייל (שירות דיוור)
 *   WEBHOOK_SECRET        — חתימה משותפת לכל ה-webhooks
 */
import { normalizeIsraeliMobile, isValidEmail, sanitizeText } from '../src/lib/validation';

type Env = Record<string, string | undefined>;
const SEGMENTS = new Set(['shidduchim', 'kalla', 'coaching30']);

/* ---------- Rate limiting (זיכרון לכל מופע; לייצור רב-מופעי: Redis/KV) ---------- */
const WINDOW_MS = 10 * 60 * 1000;
const MAX_PER_WINDOW = 6;
const hits = new Map<string, number[]>();

export function rateLimited(key: string, now = Date.now()): boolean {
  const list = (hits.get(key) || []).filter((t) => now - t < WINDOW_MS);
  list.push(now);
  hits.set(key, list);
  if (hits.size > 5000) hits.clear();
  return list.length > MAX_PER_WINDOW;
}

const json = (status: number, body: object) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' },
  });

async function post(url: string | undefined, secret: string | undefined, payload: object) {
  if (!url) return;
  await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...(secret ? { 'X-Webhook-Secret': secret } : {}) },
    body: JSON.stringify(payload),
  });
}

export async function handleLead(req: Request, env: Env, ip = 'unknown'): Promise<Response> {
  if (req.method !== 'POST') return json(405, { ok: false });

  // Origin: רק מהאתר עצמו
  const origin = req.headers.get('origin');
  if (env.SITE_URL && origin && new URL(env.SITE_URL).origin !== origin) return json(403, { ok: false });

  if (Number(req.headers.get('content-length') || 0) > 8_000) return json(413, { ok: false });
  if (rateLimited(ip)) return json(429, { ok: false, error: 'rate' });

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return json(400, { ok: false });
  }

  // Honeypot: הצלחה מדומה לבוטים
  if (sanitizeText(body.website, 200)) return json(200, { ok: true });

  const receivedAt = new Date().toISOString();

  if (body.type === 'question') {
    const question = sanitizeText(body.question, 1500);
    if (question.length < 8) return json(422, { ok: false, error: 'question' });
    const segment = SEGMENTS.has(String(body.segment)) ? String(body.segment) : '';
    // שאלה אנונימית: לא נשמר IP ולא שום מזהה
    await post(env.CRM_WEBHOOK_URL, env.WEBHOOK_SECRET, { type: 'question', question, segment, receivedAt, tags: ['anonymous-question', segment && `q:${segment}`].filter(Boolean) });
    await post(env.NOTIFY_WEBHOOK_URL, env.WEBHOOK_SECRET, { kind: 'question', text: `שאלה אנונימית חדשה${segment ? ` (${segment})` : ''}: ${question}` });
    return json(200, { ok: true });
  }

  if (body.type !== 'lead') return json(400, { ok: false });

  const name = sanitizeText(body.name, 60);
  const phone = normalizeIsraeliMobile(String(body.phone || ''));
  const email = sanitizeText(body.email, 120).toLowerCase();
  const segment = String(body.segment || '');
  if (name.length < 2 || !phone || !isValidEmail(email) || !SEGMENTS.has(segment)) {
    return json(422, { ok: false, error: 'validation' });
  }

  const lead = {
    type: 'lead',
    name,
    phone,
    email,
    segment,
    marketing: body.marketing === true,
    tags: [`lead:${segment}`, `guide:${segment}`, body.marketing === true ? 'marketing-opt-in' : 'transactional-only'],
    guide: sanitizeText(body.guide, 80),
    utm: {
      source: sanitizeText(body.utm_source, 100),
      medium: sanitizeText(body.utm_medium, 100),
      campaign: sanitizeText(body.utm_campaign, 100),
    },
    referrer: sanitizeText(body.referrer, 200),
    landing: sanitizeText(body.landing, 200),
    page: sanitizeText(body.page, 200),
    consent: sanitizeText(body.consent, 20),
    receivedAt,
  };

  try {
    await Promise.all([
      post(env.CRM_WEBHOOK_URL, env.WEBHOOK_SECRET, lead),
      post(env.EMAIL_WEBHOOK_URL, env.WEBHOOK_SECRET, { to: email, name, segment, template: `guide-${segment}` }),
      post(env.NOTIFY_WEBHOOK_URL, env.WEBHOOK_SECRET, {
        kind: 'lead',
        text: `ליד חדש · ${segment} · ${name} · ${phone}${lead.utm.source ? ` · ${lead.utm.source}` : ''}`,
      }),
    ]);
  } catch {
    return json(502, { ok: false, error: 'upstream' });
  }
  return json(200, { ok: true });
}

/** אירועי משפך ושגיאות: נקלטים ומועברים הלאה כמו שהם (ללא מזהים אישיים) */
export async function handleBeacon(req: Request, env: Env, target: 'events' | 'errors', ip = 'unknown'): Promise<Response> {
  if (req.method !== 'POST') return new Response(null, { status: 405 });
  if (Number(req.headers.get('content-length') || 0) > 16_000) return new Response(null, { status: 413 });
  if (rateLimited(`${target}:${ip}`)) return new Response(null, { status: 204 });
  try {
    const data = await req.json();
    const url = target === 'events' ? env.ANALYTICS_WEBHOOK_URL : env.ERRORS_WEBHOOK_URL;
    await post(url, env.WEBHOOK_SECRET, { target, data, at: new Date().toISOString() });
  } catch {
    /* שקט */
  }
  return new Response(null, { status: 204 });
}
