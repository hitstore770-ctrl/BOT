/**
 * Postbuild: מחשב גיבובי SHA-256 לכל סקריפט inline שנוצר בבנייה וכותב dist/_headers
 * עם כותרות אבטחה ו-CSP קשיח (script-src 'self' + hashes, ללא unsafe-inline לסקריפטים).
 * פורמט _headers נתמך ב-Netlify וב-Cloudflare Pages.
 */
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');
const { integrations } = await import(pathToFileURL(path.join(root, 'src/config/contentConfig.ts')).href);

function walk(dir) {
  return readdirSync(dir).flatMap((f) => {
    const p = path.join(dir, f);
    return statSync(p).isDirectory() ? walk(p) : p.endsWith('.html') ? [p] : [];
  });
}

const hashes = new Set();
const re = /<script(?![^>]*\bsrc=)(?![^>]*type="application\/(?:ld\+)?json")([^>]*)>([\s\S]*?)<\/script>/g;
for (const file of walk(dist)) {
  const html = readFileSync(file, 'utf8');
  for (const m of html.matchAll(re)) {
    if (!m[2].trim()) continue;
    hashes.add(`'sha256-${createHash('sha256').update(m[2], 'utf8').digest('base64')}'`);
  }
}

const extraConnect = [integrations.liveConfigUrl, integrations.leadEndpoint, integrations.analyticsEndpoint, integrations.shortenerEndpoint]
  .filter((u) => /^https?:\/\//.test(u || ''))
  .map((u) => new URL(u).origin);

const csp = [
  "default-src 'self'",
  `script-src 'self' ${[...hashes].join(' ')}`.trim(),
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self'",
  "media-src 'self'",
  `connect-src 'self' ${[...new Set(extraConnect)].join(' ')}`.trim(),
  "manifest-src 'self'",
  "worker-src 'self'",
  "frame-src 'none'",
  "frame-ancestors 'none'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  'upgrade-insecure-requests',
].join('; ');

const headers = `/*
  Content-Security-Policy: ${csp}
  X-Frame-Options: DENY
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
  Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()
  Strict-Transport-Security: max-age=63072000; includeSubDomains; preload
  Cross-Origin-Opener-Policy: same-origin

/_astro/*
  Cache-Control: public, max-age=31536000, immutable

/guides/*
  X-Robots-Tag: noindex

/portal*
  X-Robots-Tag: noindex, nofollow
  Cache-Control: no-store

/thank-you*
  X-Robots-Tag: noindex, nofollow

/admin/*
  X-Robots-Tag: noindex, nofollow
  Cache-Control: no-store

/sw.js
  Cache-Control: no-cache
`;
writeFileSync(path.join(dist, '_headers'), headers);
console.log(`postbuild: _headers written (${hashes.size} inline script hash${hashes.size === 1 ? '' : 'es'})`);
