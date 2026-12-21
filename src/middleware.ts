import { defineMiddleware } from 'astro:middleware';

/**
 * Keep error pages (404s and the like) out of the edge cache. Publishing only
 * purges the tags of real content, so a cached "not found" for a page that is
 * published later would otherwise linger until it expires.
 */
export const onRequest = defineMiddleware(async (context, next) => {
  const response = await next();
  if (response.status >= 400 && context.cache?.enabled) context.cache.set(false);
  return response;
});
