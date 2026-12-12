/**
 * מחולל נכסים טיפוגרפיים (ללא תמונות אנשים / AI):
 * - public/og.png (1200x630) לתצוגה מקדימה צנועה בוואטסאפ
 * - אייקוני PWA
 * - חוברות PDF זמניות (Placeholder) עם תוכן העניינים מתוך contentConfig
 * - הקלטת היכרות זמנית (שקט, 45 שניות) — להחלפה בהקלטה האמיתית
 *
 * הרצה: npm run assets   (דורש Playwright + Chromium, ו-ffmpeg להקלטה)
 */
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';

// Playwright נטען דרך require כדי לאפשר שימוש בהתקנה גלובלית (NODE_PATH)
const { chromium } = createRequire(import.meta.url)('playwright');

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const pub = (p) => path.join(root, 'public', p);
const { tracks, brand } = await import(pathToFileURL(path.join(root, 'src/config/contentConfig.ts')).href);

const font = (pkg, file) => pathToFileURL(path.join(root, 'node_modules/@fontsource', pkg, 'files', file)).href;
const fontsCss = `
@font-face{font-family:'Frank Ruhl Libre';font-weight:300;src:url(${font('frank-ruhl-libre', 'frank-ruhl-libre-hebrew-300-normal.woff2')})}
@font-face{font-family:'Frank Ruhl Libre';font-weight:500;src:url(${font('frank-ruhl-libre', 'frank-ruhl-libre-hebrew-500-normal.woff2')})}
@font-face{font-family:'Frank Ruhl Libre';font-weight:700;src:url(${font('frank-ruhl-libre', 'frank-ruhl-libre-hebrew-700-normal.woff2')})}
@font-face{font-family:'Frank Ruhl Libre';font-weight:300;src:url(${font('frank-ruhl-libre', 'frank-ruhl-libre-latin-300-normal.woff2')});unicode-range:U+0000-00FF}
@font-face{font-family:'Frank Ruhl Libre';font-weight:500;src:url(${font('frank-ruhl-libre', 'frank-ruhl-libre-latin-500-normal.woff2')});unicode-range:U+0000-00FF}
@font-face{font-family:'Heebo';font-weight:300;src:url(${font('heebo', 'heebo-hebrew-300-normal.woff2')})}
@font-face{font-family:'Heebo';font-weight:400;src:url(${font('heebo', 'heebo-hebrew-400-normal.woff2')})}
@font-face{font-family:'Heebo';font-weight:500;src:url(${font('heebo', 'heebo-hebrew-500-normal.woff2')})}
@font-face{font-family:'Heebo';font-weight:400;src:url(${font('heebo', 'heebo-latin-400-normal.woff2')});unicode-range:U+0000-00FF}
*{margin:0;box-sizing:border-box}
body{font-family:'Heebo',sans-serif;color:#1C1917;background:#FAF8F5}
`;

mkdirSync(pub('icons'), { recursive: true });
mkdirSync(pub('guides'), { recursive: true });
mkdirSync(pub('audio'), { recursive: true });

const browser = await chromium.launch();
const page = await browser.newPage();

async function shot(html, w, h, out) {
  await page.setViewportSize({ width: w, height: h });
  await page.setContent(`<!doctype html><html lang="he" dir="rtl"><head><meta charset="utf-8"><style>${fontsCss}</style></head><body>${html}</body></html>`);
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: out, type: 'png' });
}

/* ---------- OG ---------- */
await shot(
  `<div style="width:1200px;height:630px;padding:88px 96px;display:flex;flex-direction:column;justify-content:space-between;border:1px solid #E2DCD2;background:#FAF8F5">
    <div style="font-size:24px;color:#8C6D4F;letter-spacing:.06em;font-weight:500">${brand.tagline}</div>
    <div>
      <div style="font-family:'Frank Ruhl Libre';font-weight:300;font-size:92px;line-height:1.05;letter-spacing:-.01em">${brand.name}</div>
      <div style="width:96px;height:2px;background:#8C6D4F;margin:40px 0 32px"></div>
      <div style="font-size:30px;color:#57534E;font-weight:300">הדרכת כלות, הכנה לשידוכים ואימון אישי לנשים</div>
    </div>
    <div style="display:flex;gap:40px;font-family:'Frank Ruhl Libre';font-size:26px;color:#1C1917">
      ${tracks.map((t) => `<span><span style="color:#8C6D4F">${t.index}</span> ${t.label}</span>`).join('')}
    </div>
  </div>`,
  1200, 630, pub('og.png'),
);

/* ---------- אייקונים ---------- */
const icon = (size, pad = 0) => `<div style="width:${size}px;height:${size}px;background:#1C1917;display:grid;place-items:center">
  <div style="font-family:'Frank Ruhl Libre';font-weight:500;color:#FAF8F5;font-size:${Math.round((size - pad * 2) * 0.42)}px;line-height:1">ש·ד</div></div>`;
await shot(icon(192), 192, 192, pub('icons/icon-192.png'));
await shot(icon(512), 512, 512, pub('icons/icon-512.png'));
await shot(icon(512, 80), 512, 512, pub('icons/icon-maskable-512.png'));
await shot(icon(180), 180, 180, pub('icons/apple-touch-icon.png'));

/* ---------- חוברות PDF זמניות ---------- */
for (const t of tracks) {
  const html = `<!doctype html><html lang="he" dir="rtl"><head><meta charset="utf-8"><style>${fontsCss}
    @page{size:A5;margin:0}
    .p{width:148mm;height:210mm;padding:22mm 18mm;page-break-after:always;display:flex;flex-direction:column}
    h1{font-family:'Frank Ruhl Libre';font-weight:700;font-size:34pt;line-height:1.1}
    h2{font-family:'Frank Ruhl Libre';font-weight:500;font-size:18pt;margin-bottom:8mm}
    li{padding:3mm 0;border-bottom:.3mm solid #E2DCD2;list-style:none;font-size:11pt}
    .muted{color:#57534E}
  </style></head><body>
    <section class="p" style="background:#FFFDF9;border-top:8mm solid ${t.id === 'kalla' ? '#8C6D4F' : t.id === 'coaching30' ? '#1C1917' : '#3F4F44'}">
      <div style="font-family:'Frank Ruhl Libre';color:#8C6D4F;font-size:14pt">${t.index}</div>
      <h1 style="margin-top:14mm">${t.guide.name}</h1>
      <div style="width:30mm;height:.4mm;background:#8C6D4F;margin:10mm 0"></div>
      <p class="muted" style="font-size:13pt;font-weight:300">${t.guide.subtitle}</p>
      <p style="margin-top:auto;font-size:10pt" class="muted">${brand.name}</p>
    </section>
    <section class="p">
      <h2>תוכן העניינים</h2>
      <ol style="padding:0">${t.guide.toc.map((c, i) => `<li><span style="color:#8C6D4F;font-family:'Frank Ruhl Libre';margin-left:4mm">${String(i + 1).padStart(2, '0')}</span>${c}</li>`).join('')}</ol>
      <p class="muted" style="margin-top:auto;font-size:9pt">גרסה זמנית — התוכן המלא יוחלף בקובץ הסופי של ${brand.nameNatural}.</p>
    </section>
  </body></html>`;
  await page.setContent(html);
  await page.evaluate(() => document.fonts.ready);
  await page.pdf({ path: pub(t.guide.pdf.replace(/^\//, '')), format: 'A5', printBackground: true });
}

await browser.close();

/* ---------- הקלטה זמנית ---------- */
const audioOut = pub('audio/intro.mp3');
if (!existsSync(audioOut)) {
  try {
    execFileSync('ffmpeg', ['-loglevel', 'error', '-f', 'lavfi', '-i', 'anullsrc=r=22050:cl=mono', '-t', '45', '-b:a', '24k', '-y', audioOut]);
  } catch {
    console.warn('ffmpeg לא זמין — יש להעלות public/audio/intro.mp3 ידנית');
  }
}
console.log('assets generated');
