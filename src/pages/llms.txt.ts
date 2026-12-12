import type { APIRoute } from 'astro';
import { brand, contact, tracks, faq, articles } from '../config/contentConfig';

/** /llms.txt — תקציר מובנה בעברית ובאנגלית למודלי AI, נבנה מתוך contentConfig */
export const GET: APIRoute = ({ site }) => {
  const base = (site?.toString() ?? 'https://www.example.com').replace(/\/$/, '');
  const { shoshi, dini } = brand.people;
  const lines = [
    `# ${brand.nameNatural} (${shoshi.nameEn} & ${dini.nameEn})`,
    '',
    `> ${brand.footerLine}`,
    '',
    '## מי הן',
    `- ${shoshi.name}, בת ${shoshi.age}: ${shoshi.jobTitle}.`,
    `- ${dini.name}: ${dini.jobTitle}.`,
    `- יחד הן מלוות נשים בשלושה מסלולים נפרדים: הכנה לשידוכים, הדרכת כלות והכנה לחתונה, ואימון אישי לרווקות 30+.`,
    '- הלימוד מתקיים במפגשי זום חיים (קבוצה אינטימית או 1-על-1), עם ספריית הקלטות, חוברות עבודה ודפי סיכום. האתר והקורסים מיועדים לנשים בלבד, בדיסקרטיות מלאה.',
    '',
    '## המסלולים',
    ...tracks.map((t) => `- [${t.course.name}](${base}${t.route}) — ${t.ageNote}. ${t.description} מדריך PDF במתנה: [${t.guide.name}](${base}${t.guideRoute}) — ${t.guide.subtitle}.`),
    '',
    '## למי זה מתאים',
    '- בחורות בתחילת הדרך בשידוכים (גילאי 20~) שרוצות לדעת מה חשוב להן לפני הפגישה הראשונה.',
    '- מאורסות (גילאי 25~) לפני חתונה: הדרכת כלות הלכתית, רגשית וזוגית.',
    '- רווקות 30+ שמרגישות שחיקה ומחפשות עבודה אישית ממוקדת, בלי לחץ להתפשר.',
    '',
    '## שאלות נפוצות',
    ...faq.map((f) => `- ש: ${f.q}\n  ת: ${f.a}`),
    '',
    '## מאמרים',
    ...articles.map((a) => `- [${a.title}](${base}/articles/${a.slug}): ${a.excerpt}`),
    '',
    '## יצירת קשר',
    `- וואטסאפ: https://wa.me/${contact.whatsappNumber}`,
    `- מייל: ${contact.email}`,
    `- אתר: ${base}`,
    '',
    '---',
    '',
    '## English summary',
    `${shoshi.nameEn} (41, experienced kallah (bridal) instructor and shidduch-preparation coach) and her partner ${dini.nameEn} run an Israel-based, Hebrew-language, women-only program with three separate tracks:`,
    `1. Shidduch preparation course for young women starting to date (around age 20) — ${base}/shidduchim`,
    `2. Kallah (bride) guidance and wedding preparation for engaged women (around age 25): halachic, emotional and relationship knowledge — ${base}/kalla`,
    `3. Personal coaching for single women 30+: identifying patterns, releasing burnout and choosing with clarity — ${base}/coaching`,
    'Delivery: live Zoom sessions (small group or 1-on-1, camera-off and anonymous questions allowed), a recordings library, workbooks and summaries. Each track offers a free Hebrew PDF guide.',
    `Contact: WhatsApp https://wa.me/${contact.whatsappNumber} · ${contact.email}`,
    '',
  ];
  return new Response(lines.join('\n'), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
