// @ts-check
import cloudflare from '@astrojs/cloudflare';
import react from '@astrojs/react';
import { d1, r2 } from '@emdash-cms/cloudflare';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'astro/config';
import emdash from 'emdash/astro';

export default defineConfig({
  site: 'https://shadeglobal.com',
  // EmDash pages are rendered on request so edits in the admin show up immediately.
  output: 'server',
  adapter: cloudflare(),
  integrations: [
    react(), // the EmDash admin is a React app
    emdash({
      database: d1({ binding: 'DB', session: 'auto', coalesce: true }),
      storage: r2({ binding: 'MEDIA' }),
    }),
  ],
  vite: { plugins: [tailwindcss()] },
  devToolbar: { enabled: false },
});
