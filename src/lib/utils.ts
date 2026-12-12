import { contact, type Article } from '../config/contentConfig';

/** קצב קריאה ממוצע בעברית (מילים לדקה) */
const WPM = 150;

export function readingMinutes(article: Article): number {
  const text = [article.title, ...article.body.flatMap((b) => [b.h ?? '', b.p])].join(' ');
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(words / WPM));
}

export function formatHebrewDate(iso: string): string {
  return new Intl.DateTimeFormat('he-IL', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Jerusalem' }).format(new Date(iso));
}

export function formatZoomDate(iso: string): string {
  const d = new Date(iso);
  const day = new Intl.DateTimeFormat('he-IL', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Asia/Jerusalem' }).format(d);
  const time = new Intl.DateTimeFormat('he-IL', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'Asia/Jerusalem' }).format(d);
  return `${day} · ${time}`;
}

export function whatsappLink(text: string, number = contact.whatsappNumber): string {
  return `https://wa.me/${number}?text=${encodeURIComponent(text)}`;
}

export function shareLink(text: string): string {
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}

export function absoluteUrl(site: URL | undefined, path: string): string {
  return new URL(path, site ?? 'https://www.example.com').toString();
}
