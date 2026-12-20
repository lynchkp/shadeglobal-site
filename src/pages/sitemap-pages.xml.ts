import type { APIRoute } from 'astro';
import { getSiteSettings } from 'emdash';

/**
 * Sitemap for the fixed pages that live in code rather than the CMS.
 * Athletes, news and CMS pages are listed by EmDash at /sitemap.xml.
 */
const PATHS = ['/', '/team', '/athletes', '/news', '/brand-development', '/partners', '/contact', '/privacy'];

export const GET: APIRoute = async ({ url }) => {
  const settings = await getSiteSettings();
  const site = ((settings as any)?.url || url.origin).replace(/\/$/, '');
  const body = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...PATHS.map((p) => `  <url><loc>${site}${p}</loc></url>`),
    '</urlset>',
    '',
  ].join('\n');
  return new Response(body, {
    headers: { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'public, max-age=3600' },
  });
};
