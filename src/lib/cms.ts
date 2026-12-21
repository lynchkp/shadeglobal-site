import { getEmDashCollection, type PortableTextBlock } from 'emdash';

/** Sort by an integer `sort_order` field, lowest first, then by title. */
export function bySortOrder<T extends { data: { sort_order?: number | null; title: string } }>(a: T, b: T) {
  return (a.data.sort_order ?? 100) - (b.data.sort_order ?? 100) || a.data.title.localeCompare(b.data.title);
}

/** Plain text from Portable Text, for meta descriptions. */
export function plainText(blocks: PortableTextBlock[] | undefined | null, max = 160): string {
  const text = (blocks ?? [])
    .map((b: any) => (b.children ?? []).map((c: any) => c.text ?? '').join(''))
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim();
  return text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text;
}

export function formatDate(d: Date | string | null | undefined): string {
  if (!d) return '';
  return new Date(d).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
}

/**
 * Path or URL of a CMS image field, for social cards and structured data.
 * Uploaded files are served from EmDash's media route by storage key.
 */
export function mediaUrl(image: any): string | null {
  if (!image) return null;
  const key = image.meta?.storageKey ?? image.storageKey;
  if (key) return `/_emdash/api/media/file/${key}`;
  if (typeof image.src === 'string' && image.src) return image.src;
  if (typeof image.url === 'string' && image.url) return image.url;
  return image.id ? `/_emdash/api/media/file/${image.id}` : null;
}

/** Make a root-relative path absolute against `origin`. */
export function absoluteUrl(pathOrUrl: string | null | undefined, origin: string): string | null {
  if (!pathOrUrl) return null;
  try {
    return new URL(pathOrUrl, origin).href;
  } catch {
    return null;
  }
}

/**
 * The newest published news posts tagged with an athlete in the hidden
 * "Athletes in this story" list on each news post.
 */
export async function newsForAthlete(athleteSlug: string, limit = 3) {
  const { entries } = await getEmDashCollection('news', {
    status: 'published',
    where: { athlete: athleteSlug },
    orderBy: { published_at: 'desc' },
    limit,
  });
  return entries;
}

export interface HighlightGroup { year: string | null; items: { text: string; medal: 'gold' | 'silver' | 'bronze' | null }[] }

/**
 * Split career highlights into undated honors and a timeline grouped by the
 * leading year, newest first. The text itself is shown exactly as entered.
 */
export function groupHighlights(list: { item?: string }[] | undefined): { honors: string[]; timeline: HighlightGroup[] } {
  const honors: string[] = [];
  const byYear = new Map<string, HighlightGroup['items']>();
  for (const { item } of list ?? []) {
    const text = (item ?? '').trim();
    if (!text) continue;
    const m = text.match(/^((?:19|20)\d{2})\s+(.+)$/);
    if (!m) { honors.push(text); continue; }
    const rest = m[2];
    const medal = /\bgold\b|\b1st\b|champion\b/i.test(rest) ? 'gold' : /\bsilver\b|\b2nd\b/i.test(rest) ? 'silver' : /\bbronze\b|\b3rd\b/i.test(rest) ? 'bronze' : null;
    if (!byYear.has(m[1])) byYear.set(m[1], []);
    byYear.get(m[1])!.push({ text: rest, medal });
  }
  const timeline = [...byYear.entries()].sort(([a], [b]) => Number(b) - Number(a)).map(([year, items]) => ({ year, items }));
  return { honors, timeline };
}
