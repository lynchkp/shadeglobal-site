import type { PortableTextBlock } from 'emdash';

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
