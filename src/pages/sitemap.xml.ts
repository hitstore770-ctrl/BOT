import type { APIRoute } from 'astro';
import { tracks, articles, privacy, accessibility } from '../config/contentConfig';

/** sitemap.xml דינמי — נבנה מתוך contentConfig בכל בנייה */
export const GET: APIRoute = ({ site }) => {
  const base = (site?.toString() ?? 'https://www.example.com').replace(/\/$/, '');
  const today = new Date().toISOString().slice(0, 10);
  const urls: { loc: string; lastmod: string; priority: string }[] = [
    { loc: '/', lastmod: today, priority: '1.0' },
    ...tracks.map((t) => ({ loc: t.route, lastmod: today, priority: '0.9' })),
    ...tracks.map((t) => ({ loc: t.guideRoute, lastmod: today, priority: '0.8' })),
    ...articles.map((a) => ({ loc: `/articles/${a.slug}`, lastmod: a.updated, priority: '0.7' })),
    { loc: '/privacy', lastmod: privacy.updated, priority: '0.3' },
    { loc: '/accessibility', lastmod: accessibility.updated, priority: '0.3' },
  ];
  const body = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((u) => `  <url><loc>${base}${u.loc}</loc><lastmod>${u.lastmod}</lastmod><priority>${u.priority}</priority></url>`).join('\n')}
</urlset>
`;
  return new Response(body, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};
