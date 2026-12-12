import type { APIRoute } from 'astro';

/** robots.txt — מתיר במפורש סורקי חיפוש ו-AI לדפים הציבוריים וחוסם דפים רגישים */
const PRIVATE = ['/portal', '/admin', '/thank-you', '/api/'];
const BOTS = ['Googlebot', 'Bingbot', 'GPTBot', 'OAI-SearchBot', 'ChatGPT-User', 'ClaudeBot', 'Claude-SearchBot', 'Claude-User', 'PerplexityBot', 'Perplexity-User', 'Applebot'];

export const GET: APIRoute = ({ site }) => {
  const base = (site?.toString() ?? 'https://www.example.com').replace(/\/$/, '');
  const block = (ua: string) => [`User-agent: ${ua}`, 'Allow: /', ...PRIVATE.map((p) => `Disallow: ${p}`), ''].join('\n');
  const body = [
    '# שושי הורוביץ & דיני אופן — robots.txt',
    ...BOTS.map(block),
    block('*'),
    `Sitemap: ${base}/sitemap.xml`,
    '',
  ].join('\n');
  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
