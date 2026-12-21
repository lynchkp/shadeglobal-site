// @ts-check
import cloudflare from '@astrojs/cloudflare';
import { cacheCloudflare } from '@astrojs/cloudflare/cache';
import react from '@astrojs/react';
import { d1, r2 } from '@emdash-cms/cloudflare';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'astro/config';
import { fileURLToPath } from 'node:url';
import emdash from 'emdash/astro';

export default defineConfig({
  site: 'https://shadeglobal.com',
  // EmDash pages are rendered on request so edits in the admin show up immediately.
  output: 'server',
  adapter: cloudflare(),
  // Cache finished public pages at Cloudflare's edge so most visits skip
  // rendering. EmDash purges the affected pages by tag whenever content is
  // published, so edits still show up right away; maxAge is only a backstop.
  cache: { provider: cacheCloudflare() },
  routeRules: Object.fromEntries(
    ['/', '/athletes', '/athletes/[slug]', '/news', '/news/[slug]', '/team', '/partners',
     '/brand-development', '/privacy', '/[slug]'].map((r) => [r, { maxAge: 3600, swr: 86400 }]),
  ),
  integrations: [
    react(), // the EmDash admin is a React app
    emdash({
      database: d1({ binding: 'DB', session: 'auto', coalesce: true }),
      storage: r2({ binding: 'MEDIA' }),
      plugins: [
        {
          // Adds a news "Athletes in this story" tag for each new athlete.
          id: 'shade-athlete-tags',
          version: '1.0.0',
          format: 'native',
          entrypoint: fileURLToPath(new URL('./src/plugins/athlete-tags.ts', import.meta.url)),
          capabilities: ['content:read', 'taxonomies:write'],
        },
        {
          // Sends the CMS's sign-in links and invites (Resend for now).
          id: 'shade-site-email',
          version: '1.0.0',
          format: 'native',
          entrypoint: fileURLToPath(new URL('./src/plugins/site-email.ts', import.meta.url)),
          capabilities: ['hooks.email-transport:register'],
        },
      ],
    }),
  ],
  vite: { plugins: [tailwindcss()] },
  devToolbar: { enabled: false },
});
