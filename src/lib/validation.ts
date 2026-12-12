/**
 * אימות ונירמול קלטים — משמש גם בצד הלקוח וגם בצד השרת.
 */

/** נירמול טלפון נייד ישראלי לפורמט 05XXXXXXXX. מחזיר null אם לא תקין */
export function normalizeIsraeliMobile(input: string): string | null {
  let d = (input || '').replace(/[^\d+]/g, '');
  if (d.startsWith('+')) d = d.slice(1);
  if (d.startsWith('00972')) d = d.slice(5);
  else if (d.startsWith('972')) d = d.slice(3);
  if (d.length === 9 && d.startsWith('5')) d = '0' + d;
  return /^05\d{8}$/.test(d) ? d : null;
}

export function formatIsraeliMobile(normalized: string): string {
  return `${normalized.slice(0, 3)}-${normalized.slice(3)}`;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
export function isValidEmail(email: string): boolean {
  return EMAIL_RE.test((email || '').trim());
}

const DOMAIN_FIXES: Record<string, string> = {
  'gamil.com': 'gmail.com',
  'gmial.com': 'gmail.com',
  'gmal.com': 'gmail.com',
  'gmaill.com': 'gmail.com',
  'gmail.co': 'gmail.com',
  'gmail.con': 'gmail.com',
  'gmail.cm': 'gmail.com',
  'gmail.co.il': 'gmail.com',
  'gnail.com': 'gmail.com',
  'hotmial.com': 'hotmail.com',
  'hotmal.com': 'hotmail.com',
  'hotmail.co': 'hotmail.com',
  'yaho.com': 'yahoo.com',
  'yahoo.co': 'yahoo.com',
  'walla.co': 'walla.co.il',
  'walla.com': 'walla.co.il',
  'wala.co.il': 'walla.co.il',
  'outlok.com': 'outlook.com',
  'outlook.co': 'outlook.com',
  'icloud.co': 'icloud.com',
  'iclod.com': 'icloud.com',
};

/** מחזיר הצעת תיקון למייל עם שגיאת הקלדה נפוצה בדומיין, או null */
export function suggestEmail(email: string): string | null {
  const v = (email || '').trim().toLowerCase();
  const at = v.lastIndexOf('@');
  if (at < 1) return null;
  const domain = v.slice(at + 1);
  const fix = DOMAIN_FIXES[domain];
  return fix ? `${v.slice(0, at)}@${fix}` : null;
}

/** ניקוי טקסט חופשי: הסרת תגיות, תווי בקרה וקיצור */
export function sanitizeText(input: unknown, max = 2000): string {
  return String(input ?? '')
    .replace(/<[^>]*>/g, '')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .replace(/[<>]/g, '')
    .trim()
    .slice(0, max);
}
