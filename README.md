# shadeglobal.com

The rebuild of [shadeglobal.com](https://shadeglobal.com): an [Astro](https://astro.build) site with the [EmDash](https://emdashcms.com) CMS, styled with Tailwind CSS and deployed to Cloudflare Workers. Content lives in Cloudflare D1 (database) and R2 (media) and is edited in the admin at `/_emdash/admin`.

## Develop

```sh
npm install
npm run dev        # http://localhost:4321 (admin at /_emdash/admin)
npm run build      # build for Cloudflare
npm run deploy     # build and deploy with the Cloudflare CLI (needs `npx cf auth login`)
```

To load the sample content locally, start the dev server and open
`http://localhost:4321/_emdash/api/setup/dev-bypass?content=1`. Local data lives in `.cloudflare/state/`; delete that folder to start over.

## Content model

Defined in `seed/seed.json` and applied the first time the site starts with an empty database.

| Collection | Shown on | Fields |
| --- | --- | --- |
| Athletes | `/athletes`, `/athletes/[slug]`, home | Name, headline, photo, career highlights, background, social links, sport, featured |
| News | `/news`, `/news/[slug]`, home | Headline, image, summary, story, original source |
| Brand Development | `/brand-development` | Name, role, image, about, website, video |
| Partners | `/partners`, home | Name, logo |
| Team | `/team` | Name, title, headshot, bio |
| Pages | `/[slug]` | Title, content |

The sample entries in the seed are copied word for word from the original site.

## Layout

| Path | What it is |
| --- | --- |
| `src/pages/` | One file per page (`index.astro` is the home page) |
| `src/layouts/Base.astro` | Page shell: head tags, header, footer |
| `src/components/` | Header, Footer and shared pieces |
| `src/styles/global.css` | Tailwind import and brand tokens (colours, fonts) |
| `src/assets/` | Images, optimised at build time |
| `public/` | Files copied as-is (favicon, `_redirects`) |
| `cloudflare.config.ts` | Cloudflare Worker, D1, R2 and cron config |
| `src/worker.ts` | Worker entry point (EmDash scheduled publishing and co-editing) |
| `seed/seed.json` | Content types and sample content |

## Brand

| Token | Value | Use |
| --- | --- | --- |
| `brand-cyan` | `#01A1DD` | Logo cyan: headings, buttons, graphics |
| `brand-cyan-ink` | `#0077A8` | Body-size links (passes WCAG AA on white) |
| `brand-gray` | `#8B8C8E` | Logo gray |
| `ink` | `#111111` | Text and footer |
| Font | Raleway (variable, self-hosted) | Thin headings, regular body |

## Deploying on Cloudflare

Workers Builds settings: build command `npm run build`, deploy command `npm run release` (runs `cf deploy --prebuilt`). The first deploy creates the `shadeglobal-site` D1 database and session KV namespace. The `shadeglobal-media` R2 bucket must be created by hand first (R2 Object Storage, Create bucket), because the deploy can't create it. Then visit `/_emdash/admin` to run the setup wizard and create the admin account (passkey).

Importing content (including the WordPress import) needs the Workers Paid plan; the Free plan's 10 ms CPU limit is too low for media processing.

## Roadmap

1. Foundation: scaffold, brand tokens, home page (this commit)
2. Content import from the WordPress.com export
3. Design system review
4. Remaining pages and redirects from the old URLs
5. Contact form (Workers endpoint and Turnstile)
6. Accessibility, performance and SEO pass
7. Optional Git-based CMS
8. DNS cutover (keep the email records)
