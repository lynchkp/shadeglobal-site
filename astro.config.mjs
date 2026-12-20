// @ts-check
import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  site: 'https://shadeglobal.com',
  // Fully static for now. Add the @astrojs/cloudflare adapter when the
  // contact form endpoint is built (phase 5).
  output: 'static',
  vite: { plugins: [tailwindcss()] },
});
