// @ts-check
import { defineConfig } from 'astro/config';

// כתובת האתר הקנונית. יש להגדיר SITE_URL בסביבת הבנייה (למשל https://www.domain.co.il)
const SITE_URL = process.env.SITE_URL || 'https://www.example.com';

export default defineConfig({
  site: SITE_URL,
  output: 'static',
  trailingSlash: 'never',
  build: {
    format: 'file',
    inlineStylesheets: 'auto',
  },
  compressHTML: true,
  devToolbar: { enabled: false },
  vite: {
    build: {
      // סקריפטים נשארים כקבצים חיצוניים כדי לאפשר CSP קשיח (script-src 'self')
      assetsInlineLimit: 0,
    },
  },
});
