import { SchemaRegistry, handleContentCreate } from 'emdash';

export const INQUIRY_TYPES = [
  'Brand partnership or endorsement',
  'Speaking or appearance',
  'Media or press',
  'Athlete representation',
  'Something else',
] as const;

/** Inquiries are stored as drafts in a private, non-routable CMS collection. */
export const INQUIRIES_COLLECTION = {
  slug: 'inquiries',
  label: 'Inquiries',
  labelSingular: 'Inquiry',
  icon: 'inbox',
  sortOrder: 0,
  description: 'Messages sent through the contact form. Never shown on the website.',
  supports: ['drafts' as const],
  routable: false,
};

export const INQUIRY_FIELDS = [
  { slug: 'title', label: 'Name', type: 'string' as const, required: true, searchable: true },
  { slug: 'email', label: 'Email', type: 'string' as const, required: true, searchable: true },
  { slug: 'organization', label: 'Company or organization', type: 'string' as const, searchable: true },
  { slug: 'phone', label: 'Phone', type: 'string' as const },
  { slug: 'inquiry_type', label: 'Type of inquiry', type: 'select' as const, validation: { options: [...INQUIRY_TYPES] } },
  { slug: 'athlete', label: 'Athlete', type: 'string' as const, searchable: true },
  { slug: 'message', label: 'Message', type: 'text' as const, required: true, searchable: true },
  { slug: 'page', label: 'Sent from page', type: 'string' as const },
  { slug: 'handled', label: 'Handled', type: 'boolean' as const, defaultValue: false },
  { slug: 'email_alert', label: 'Email alert', type: 'string' as const },
];

/** Create the collection on first use, so existing sites need no manual setup. */
export async function ensureInquiries(db: any) {
  const registry = new SchemaRegistry(db);
  const existing = await registry.getCollection('inquiries');
  if (existing) {
    // Add fields introduced after the collection was first created.
    for (const [i, f] of INQUIRY_FIELDS.entries()) {
      if (!(await registry.getField('inquiries', f.slug))) await registry.createField('inquiries', { ...f, sortOrder: i } as any);
    }
    return;
  }
  try {
    await registry.createCollection(INQUIRIES_COLLECTION as any);
  } catch (err) {
    // Another request may have created it at the same moment.
    if (!(await registry.getCollection('inquiries'))) throw err;
    return;
  }
  for (const [i, f] of INQUIRY_FIELDS.entries()) await registry.createField('inquiries', { ...f, sortOrder: i } as any);
}

export async function saveInquiry(db: any, data: Record<string, unknown>) {
  await ensureInquiries(db);
  const res = await handleContentCreate(db, 'inquiries', { data, status: 'draft' });
  if (!res.success) throw new Error(`Could not save inquiry: ${JSON.stringify((res as any).error)}`);
}
