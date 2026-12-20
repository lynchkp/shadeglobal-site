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
