# שושי הורוביץ & דיני אופן — אתר הדרכות, קורסים ואימון אישי

אתר סטטי (SSG) ב-[Astro](https://astro.build), בעברית מלאה ו-RTL. כל התוכן מרונדר ל-HTML מלא בזמן הבנייה (נגיש לגוגל ולסורקי AI), ו-JavaScript משמש רק לשכבת האינטראקציה. אין בו ספריות צד שלישי בצד הלקוח, ולא נטענים ממנו פיקסלים או גופנים מצד שלישי.

## הרצה

```bash
npm install
npm run dev          # פיתוח: http://localhost:4321
npm run build        # בנייה ל-dist/ + כתיבת dist/_headers (CSP עם hashes)
npm run preview      # תצוגה של הבנייה
npm run check        # בדיקת TypeScript
npm run assets       # יצירה מחדש של og.png, אייקונים, חוברות PDF זמניות והקלטה זמנית
```

בבנייה יש להגדיר את `SITE_URL` (ראו `.env.example`). הכתובת משמשת ל-canonical, ל-sitemap, ל-JSON-LD ולבדיקת Origin בשרת.

## מבנה

| נתיב | תפקיד |
|---|---|
| `src/config/contentConfig.ts` | **כל** הטקסטים, הקישורים, השאלות והתשובות, המאמרים והגדרות הניהול. זו השכבה שמסך הניהול יכתוב אליה |
| `src/lib/cookieManager.ts` | מנוע עוגיות First-Party: רישום, הסכמה, נפילה ל-localStorage/sessionStorage, טיוטות טפסים |
| `src/lib/validation.ts` | נירמול טלפון ישראלי, תיקון שגיאות הקלדה במייל, ניקוי קלט (משותף ללקוח ולשרת) |
| `src/lib/schema.ts` | JSON-LD: ‏`Person` ×2, ‏`Organization`, ‏`Course` ×3, ‏`FAQPage`, ‏`Article`, ‏`BreadcrumbList` |
| `src/components/` | רכיבי Astro (layout / home / dialogs / pages / ui) |
| `src/scripts/` | צד לקוח: שער, מאפיין קהל, טפסים, אודיו, טאבים, נגישות, אנליטיקה |
| `src/pages/` | דפים + `sitemap.xml`, `robots.txt`, `llms.txt` שנבנים מה-config |
| `server/leadHandler.ts` | קליטת לידים ושאלות: Origin, Rate Limit, Honeypot, אימות, ניקוי XSS, תיוג CRM, התראות |
| `netlify/functions/` | עטיפות דקות ל-`/api/lead`, `/api/events`, `/api/errors` |
| `scripts/postbuild.mjs` | חישוב SHA-256 לסקריפטים inline וכתיבת כותרות אבטחה ל-`dist/_headers` |

## עוגיות

| שם | תוקף | קטגוריה |
|---|---|---|
| `gender_verified` | 30 יום | הכרחית |
| `access_denied` | 24 שעות | הכרחית |
| `cookie_consent` | 180 יום | הכרחית |
| `a11y_prefs` | 180 יום | הכרחית |
| `user_segment` | 90 יום | פונקציונלית |
| `freebie_claimed` | 90 יום | פונקציונלית |
| `audio_progress` | 7 ימים | פונקציונלית |
| `visit_count` | 90 יום | סטטיסטית |
| `utm_data` | 30 יום | שיווקית |

עוגיות שאינן הכרחיות נשמרות לצמיתות רק אחרי לחיצה על "אישור" בבאנר. עד אז הן נשמרות בסשן בלבד, ואם הגולשת בוחרת "רק הכרחיות" הן נשארות שם. אם עוגיות חסומות (גלישה בסתר, הדפדפן הפנימי של וואטסאפ או אינסטגרם), המנוע עובר ל-localStorage ואחריו ל-sessionStorage. את עוגיית `auth_session` קובע השרת של האזור האישי.

## לפני עלייה לאוויר — ממלאי מקום להחלפה

- [ ] `contact.whatsappNumber`, `contact.email`, רכזת הנגישות (`contentConfig.ts`)
- [ ] `SITE_URL` בסביבת הבנייה ובשרת
- [ ] חוברות ה-PDF הסופיות ב-`public/guides/`. הקבצים הנוכחיים הם כריכה ותוכן עניינים בלבד
- [ ] הקלטת ההיכרות ב-`public/audio/intro.mp3`. הקובץ הנוכחי הוא 45 שניות של שקט
- [ ] חתימות היד ב-`src/components/ui/Signature.astro`. הקיימות הן Placeholder וקטורי
- [ ] `admin.nextZoom`: מועד המפגש הפתוח הבא (הרצועה מוסתרת אוטומטית אחרי שהמועד עובר)
- [ ] `letter.stats`: נתוני ניסיון מדויקים
- [ ] טקסטי ההמלצות הזמניים, וטיוטות המאמרים ושאלות ותשובות, לאישור שושי ודיני
- [ ] משתני ה-webhook בשרת (CRM, התראות, מייל)
- [ ] נקודת קצה לאזור האישי (`integrations.portalLoginEndpoint`). כרגע מוצגת הודעת "ייפתח בקרוב"

## ניהול

- **מתגים סטטיים**: אובייקט `admin` ב-`contentConfig.ts`, שכולל את פס ההודעה, תגית הזמינות של 30+, מצב רשימת ההמתנה לכל מסלול, מועד הזום, Exit-Intent ותזכורת הביקור השלישי.
- **מתגים חיים בלי בנייה מחדש**: אפשר להגדיר `integrations.liveConfigUrl` לכל JSON, למשל Firebase Remote Config או Firestore REST, במבנה הזה:
  `{ "announcement": {"enabled": true, "text": "…", "href": "/kalla"}, "coachingAvailability": {"enabled": true, "text": "…"}, "waitlist": {"kalla": true}, "waitlistText": {"kalla": "…"} }`
- **שאלות ותשובות חדשות** נכנסות למערך `faq`. אחרי בנייה (Build Hook מהאדמין) הן מתעדכנות אוטומטית בדף, ב-`FAQPage` JSON-LD וב-`llms.txt`.
- **מחולל קישורים עם UTM**: בכתובת `/admin/links`. הדף חסום ב-robots ומסומן noindex.

## פריסה

מוגדרת ל-Netlify (`netlify.toml`, `_headers`, Functions). קובץ `_headers` נתמך גם ב-Cloudflare Pages. הלוגיקה ב-`server/leadHandler.ts` בנויה על Fetch API סטנדרטי, כך שאפשר לעטוף אותה ל-Vercel או ל-Firebase Functions בלי שינוי.

ה-Rate Limiting בשרת נשמר בזיכרון של כל מופע. בפריסה עם כמה מופעים כדאי להעביר אותו ל-KV או ל-Redis.
