# shadeglobal.com

The rebuild of [shadeglobal.com](https://shadeglobal.com): a static [Astro](https://astro.build) site styled with Tailwind CSS and deployed to Cloudflare Workers (static assets).

## Develop

```sh
npm install
npm run dev        # http://localhost:4321
npm run build      # outputs ./dist
npm run preview    # build, then serve with wrangler like production
npm run deploy     # build and deploy to Cloudflare (needs `wrangler login`)
```

## Layout

| Path | What it is |
| --- | --- |
| `src/pages/` | One file per page (`index.astro` is the home page) |
| `src/layouts/Base.astro` | Page shell: head tags, header, footer |
| `src/components/` | Header, Footer and shared pieces |
| `src/styles/global.css` | Tailwind import and brand tokens (colours, fonts) |
| `src/assets/` | Images, optimised at build time |
| `public/` | Files copied as-is (favicon, `_redirects`) |
| `wrangler.jsonc` | Cloudflare Workers config |

## Brand

| Token | Value | Use |
| --- | --- | --- |
| `brand-cyan` | `#01A1DD` | Logo cyan: headings, buttons, graphics |
| `brand-cyan-ink` | `#0077A8` | Body-size links (passes WCAG AA on white) |
| `brand-gray` | `#8B8C8E` | Logo gray |
| `ink` | `#111111` | Text and footer |
| Font | Raleway (variable, self-hosted) | Thin headings, regular body |

## Deploying on Cloudflare

In the Cloudflare dashboard, go to Workers & Pages, choose Create, then import this GitHub repository. Use `npm run build` as the build command and `npx wrangler deploy` as the deploy command. Every push to `main` then deploys, and other branches get preview URLs.

## Roadmap

1. Foundation: scaffold, brand tokens, home page (this commit)
2. Content import from the WordPress.com export
3. Design system review
4. Remaining pages and redirects from the old URLs
5. Contact form (Workers endpoint and Turnstile)
6. Accessibility, performance and SEO pass
7. Optional Git-based CMS
8. DNS cutover (keep the email records)
