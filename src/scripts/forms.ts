/**
 * טפסים ומשפך 3 הפרסים:
 * Quick-Claim Modal, אימות ונירמול, הצעת תיקון מייל, Honeypot + מלכודת זמן,
 * נעילת שליחה כפולה, טיוטה ב-localStorage, UTM נסתר, freebie_claimed ותיוג מסלול ל-CRM.
 */
import { drafts, getConsent } from '../lib/cookieManager';
import { normalizeIsraeliMobile, isValidEmail, suggestEmail } from '../lib/validation';
import type { Segment } from '../config/contentConfig';
import { $, $$, announce, config, isSegment } from './config';
import { addClaimed, getClaimed, getSegment, getUtm, setSegment } from './segment';
import { openDialog } from './dialogs';
import { track } from './analytics';

type Result = { ok: true; demo?: boolean } | { ok: false; reason: 'rate' | 'error' };

async function submitPayload(payload: Record<string, unknown>): Promise<Result> {
  const url = config().integrations.leadEndpoint;
  const local = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);
  if (!url) return { ok: true, demo: true };
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      credentials: 'same-origin',
    });
    if (res.ok) return { ok: true };
    if (res.status === 429) return { ok: false, reason: 'rate' };
    // תצוגה מקומית ללא שרת: מצב הדגמה
    if (local && (res.status === 404 || res.status === 405)) return { ok: true, demo: true };
    return { ok: false, reason: 'error' };
  } catch {
    if (local) return { ok: true, demo: true };
    return { ok: false, reason: 'error' };
  }
}

function setError(form: HTMLFormElement, name: string, msg: string) {
  const input = form.elements.namedItem(name) as HTMLInputElement | null;
  if (!input) return;
  const err = document.getElementById(`${input.id}-err`);
  if (err) err.textContent = msg;
  if (msg) input.setAttribute('aria-invalid', 'true');
  else input.removeAttribute('aria-invalid');
}

function fillHidden(form: HTMLFormElement) {
  const utm = getUtm();
  const set = (n: string, v = '') => {
    const el = form.elements.namedItem(n) as HTMLInputElement | null;
    if (el) el.value = v;
  };
  set('utm_source', utm.utm_source);
  set('utm_medium', utm.utm_medium);
  set('utm_campaign', utm.utm_campaign);
  set('referrer', utm.referrer);
  set('landing', utm.landing || location.pathname);
  set('started_at', String(Date.now()));
}

function lockButton(btn: HTMLButtonElement, on: boolean) {
  btn.disabled = on;
  btn.setAttribute('aria-busy', String(on));
  btn.textContent = on ? btn.dataset.sending! : btn.dataset.label!;
}

/* ---------------- טופס ליד ---------------- */

function validateLead(form: HTMLFormElement): { ok: boolean; phone?: string } {
  const e = config().errors;
  const name = (form.elements.namedItem('name') as HTMLInputElement).value.trim();
  const phoneRaw = (form.elements.namedItem('phone') as HTMLInputElement).value;
  const email = (form.elements.namedItem('email') as HTMLInputElement).value.trim();
  const phone = normalizeIsraeliMobile(phoneRaw);
  setError(form, 'name', name.length >= 2 ? '' : e.name);
  setError(form, 'phone', phone ? '' : e.phone);
  setError(form, 'email', isValidEmail(email) ? '' : e.email);
  const firstBad = form.querySelector<HTMLInputElement>('[aria-invalid="true"]');
  firstBad?.focus();
  return { ok: !firstBad, phone: phone ?? undefined };
}

function wireEmailSuggest(form: HTMLFormElement) {
  const input = form.elements.namedItem('email') as HTMLInputElement;
  const box = document.getElementById(`${input.id}-suggest`);
  if (!box) return;
  const check = () => {
    const s = suggestEmail(input.value);
    box.textContent = '';
    if (!s) return;
    box.append(`${config().errors.emailSuggest}`);
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'link';
    b.textContent = s;
    b.dir = 'ltr';
    b.addEventListener('click', () => {
      input.value = s;
      box.textContent = '';
      setError(form, 'email', '');
      input.focus();
    });
    box.append(' ', b, '?');
  };
  input.addEventListener('blur', check);
  input.addEventListener('input', () => {
    if (box.textContent) check();
  });
}

function wireDraft(form: HTMLFormElement) {
  const id = `lead`;
  const fields = ['name', 'phone', 'email'];
  const d = drafts.load(id);
  if (d) fields.forEach((f) => {
    const el = form.elements.namedItem(f) as HTMLInputElement;
    if (el && !el.value && d[f]) el.value = d[f];
  });
  let t: number | undefined;
  form.addEventListener('input', () => {
    clearTimeout(t);
    t = window.setTimeout(() => {
      const data: Record<string, string> = {};
      fields.forEach((f) => (data[f] = (form.elements.namedItem(f) as HTMLInputElement).value));
      drafts.save(id, data);
    }, 400);
  });
}

function openPdf(segment: Segment) {
  const pdf = config().tracks[segment].pdf;
  track('pdf_open', { label: segment });
  const w = window.open(pdf, '_blank', 'noopener');
  return !!w;
}

function portalHref(segment: Segment) {
  const p = new URLSearchParams({ stage: segment });
  const utm = getUtm();
  if (utm.utm_source) p.set('utm_source', utm.utm_source);
  if (utm.utm_campaign) p.set('utm_campaign', utm.utm_campaign);
  return `/portal?${p}`;
}

/** כל כפתורי "לקבלת החוברת": מחליפים טקסט/יעד אם החוברת כבר התקבלה */
export function refreshClaimButtons() {
  const claimed = getClaimed();
  const tracks = config().tracks;
  $$<HTMLAnchorElement>('[data-claim-btn]').forEach((btn) => {
    const s = btn.dataset.claimBtn as Segment;
    if (claimed.includes(s)) {
      btn.textContent = tracks[s].claimedCta;
      btn.href = portalHref(s);
      btn.removeAttribute('data-claim');
      btn.classList.replace('btn-primary', 'btn-outline');
    }
  });
}

function showClaim(segment: Segment, trigger?: HTMLElement | null) {
  const d = openDialog('claim-dialog', trigger);
  if (!d) return;
  $$('[data-claim-head]', d).forEach((h) => (h.hidden = h.dataset.claimHead !== segment));
  $('[data-claim-view="form"]', d)!.hidden = false;
  $('[data-claim-view="success"]', d)!.hidden = true;
  const form = $<HTMLFormElement>('form[data-form="lead"]', d)!;
  (form.elements.namedItem('segment') as HTMLInputElement).value = segment;
  fillHidden(form);
  setSegment(segment);
  track('claim_open', { label: segment });
  setTimeout(() => (form.elements.namedItem('name') as HTMLInputElement).focus(), 50);
}

export function initLeadForms() {
  document.addEventListener('click', (e) => {
    const btn = (e.target as Element).closest<HTMLElement>('[data-claim]');
    if (!btn) return;
    const s = btn.dataset.claim;
    if (!isSegment(s)) return;
    // דפי נחיתה עם טופס מוטמע: גלילה לטופס במקום מודל
    const inline = document.querySelector<HTMLFormElement>(`form[data-form="lead"][data-inline="${s}"]`);
    e.preventDefault();
    if (inline) {
      inline.scrollIntoView({ behavior: 'smooth', block: 'center' });
      (inline.elements.namedItem('name') as HTMLInputElement).focus({ preventScroll: true });
      return;
    }
    showClaim(s, btn);
  });

  $$<HTMLFormElement>('form[data-form="lead"]').forEach((form) => {
    fillHidden(form);
    wireEmailSuggest(form);
    wireDraft(form);
    let locked = false;

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (locked) return; // נעילת שליחה כפולה
      const status = $('.form__status', form)!;
      status.textContent = '';
      const v = validateLead(form);
      if (!v.ok) return;

      const fd = new FormData(form);
      const segment = (fd.get('segment') as Segment) || getSegment() || 'shidduchim';
      const btn = form.querySelector<HTMLButtonElement>('button[type="submit"]')!;

      // Honeypot / מלכודת זמן: הצלחה שקטה בלי שליחה
      const tooFast = Date.now() - Number(fd.get('started_at') || 0) < 1500;
      const isBot = !!String(fd.get('website') || '').trim() || tooFast;

      locked = true;
      lockButton(btn, true);
      const payload = {
        type: 'lead',
        name: String(fd.get('name') || '').trim(),
        phone: v.phone,
        email: String(fd.get('email') || '').trim().toLowerCase(),
        marketing: fd.get('marketing') === 'yes',
        segment,
        tag: `lead:${segment}`, // תיוג אוטומטי ל-CRM לפי מסלול
        guide: config().tracks[segment].guideName,
        utm_source: fd.get('utm_source'),
        utm_medium: fd.get('utm_medium'),
        utm_campaign: fd.get('utm_campaign'),
        referrer: fd.get('referrer'),
        landing: fd.get('landing'),
        page: location.pathname,
        consent: getConsent() || 'none',
        website: fd.get('website'),
      };
      track('claim_submit', { label: segment });
      const res = isBot ? ({ ok: true } as Result) : await submitPayload(payload);
      lockButton(btn, false);
      locked = false;

      if (!res.ok) {
        status.textContent = res.reason === 'rate' ? config().errors.rate : config().errors.submit;
        return;
      }
      if ('demo' in res && res.demo) console.info('[demo] ליד נשמר במצב הדגמה (אין שרת מחובר):', payload);

      drafts.clear('lead');
      addClaimed(segment);
      setSegment(segment);
      refreshClaimButtons();
      track('claim_success', { label: segment });
      openPdf(segment);

      const dialog = form.closest('dialog');
      if (dialog) {
        $('[data-claim-view="form"]', dialog)!.hidden = true;
        const success = $('[data-claim-view="success"]', dialog)!;
        success.hidden = false;
        $<HTMLAnchorElement>('[data-pdf-link]', success)!.href = config().tracks[segment].pdf;
        const portal = success.querySelector<HTMLAnchorElement>('a[href^="/portal"]');
        if (portal) portal.href = portalHref(segment);
        success.querySelector<HTMLElement>('h2')?.focus();
        form.reset();
      } else {
        // דף נחיתה: מעבר לדף תודה עם פרמטרים
        location.href = `/thank-you?stage=${segment}`;
      }
      announce('החוברת נשלחה');
    });
  });

  refreshClaimButtons();
}

/* ---------------- שאלה אנונימית ---------------- */

export function initQuestionForm() {
  const form = document.querySelector<HTMLFormElement>('form[data-form="question"]');
  if (!form) return;
  const dialog = form.closest('dialog');
  let locked = false;

  dialog?.addEventListener('close', () => {
    $('[data-q-view="form"]', dialog)!.hidden = false;
    $('[data-q-view="success"]', dialog)!.hidden = true;
  });
  document.querySelectorAll('[data-open-dialog="question-dialog"]').forEach((b) =>
    b.addEventListener('click', () => {
      (form.elements.namedItem('started_at') as HTMLInputElement).value = String(Date.now());
      const s = getSegment();
      if (s) (form.elements.namedItem('segment') as HTMLSelectElement).value = s;
    }),
  );

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (locked) return;
    const status = $('.form__status', form)!;
    status.textContent = '';
    const text = (form.elements.namedItem('question') as HTMLTextAreaElement).value.trim();
    setError(form, 'question', text.length >= 8 ? '' : config().errors.question);
    if (text.length < 8) {
      (form.elements.namedItem('question') as HTMLTextAreaElement).focus();
      return;
    }
    const fd = new FormData(form);
    const isBot = !!String(fd.get('website') || '').trim() || Date.now() - Number(fd.get('started_at') || 0) < 1500;
    const btn = form.querySelector<HTMLButtonElement>('button[type="submit"]')!;
    locked = true;
    lockButton(btn, true);
    const res = isBot
      ? ({ ok: true } as Result)
      : await submitPayload({ type: 'question', question: text, segment: fd.get('segment') || '', website: fd.get('website') });
    lockButton(btn, false);
    locked = false;
    if (!res.ok) {
      status.textContent = res.reason === 'rate' ? config().errors.rate : config().errors.submit;
      return;
    }
    track('question_submit');
    form.reset();
    if (dialog) {
      $('[data-q-view="form"]', dialog)!.hidden = true;
      const s = $('[data-q-view="success"]', dialog)!;
      s.hidden = false;
      s.querySelector<HTMLElement>('h2')?.focus();
    }
  });
}
