import { defineMiddleware } from 'astro:middleware';
import { waitUntil } from 'cloudflare:workers';
import { legacyRedirect } from './redirects';

const PRODUCTION_HOST = 'shadeglobal.com';
const IMAGE_CACHE_SECONDS = 60 * 60 * 24 * 365;

/**
 * - Resized images (/_image) are keyed by the media file's storage key, which
 *   never changes for a given upload, so each rendition is cached at the edge
 *   and in the browser for a year instead of being re-resized on every view.
 * - Error pages (404s and the like) stay out of the edge cache. Publishing only
 *   purges the tags of real content, so a cached "not found" for a page that is
 *   published later would otherwise linger until it expires.
 */
export const onRequest = defineMiddleware(async (context, next) => {
  const { pathname, hostname } = context.url;
  if (hostname === 'www.shadeglobal.com') {
    const url = new URL(context.url);
    url.hostname = PRODUCTION_HOST;
    return Response.redirect(url.toString(), 301);
  }
  if (!pathname.startsWith('/_') && (context.request.method === 'GET' || context.request.method === 'HEAD')) {
    const target = legacyRedirect(pathname);
    if (target && target !== pathname) return context.redirect(target, 301);
  }
  if (context.url.pathname === '/_image' && context.request.method === 'GET') {
    const cache = (globalThis as any).caches?.default as Cache | undefined;
    const key = new Request(context.url.toString(), { method: 'GET' });
    const hit = cache ? await cache.match(key) : undefined;
    if (hit) return hit;
    const fresh = await next();
    if (!fresh.ok) return fresh;
    const response = new Response(fresh.body, fresh);
    response.headers.set('Cache-Control', `public, max-age=${IMAGE_CACHE_SECONDS}, immutable`);
    if (cache) waitUntil(cache.put(key, response.clone()));
    return response;
  }

  let response = await next();
  // Keep the workers.dev preview (and any other non-production host) out of search results.
  if (hostname !== PRODUCTION_HOST) {
    response = new Response(response.body, response);
    response.headers.set('X-Robots-Tag', 'noindex, nofollow');
  }
  if (response.status >= 400 && context.cache?.enabled) context.cache.set(false);
  return response;
});
