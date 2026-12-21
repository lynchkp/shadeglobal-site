import { definePlugin } from 'emdash';

/**
 * Keeps the hidden "Athletes in this story" tag list on news posts in step
 * with the athletes collection: saving an athlete adds a matching tag (same
 * slug and name) if there isn't one yet, so new athletes can be tagged on
 * stories right away.
 */
export function createPlugin() {
  return definePlugin({
    id: 'shade-athlete-tags',
    version: '1.0.0',
    capabilities: ['content:read', 'taxonomies:write'],
    hooks: {
      'content:afterSave': async (event, ctx) => {
        if (event.collection !== 'athletes') return;
        const content = event.content as { slug?: string | null; data?: { title?: string } };
        const slug = content.slug;
        const label = content.data?.title?.trim();
        if (!slug || !label || !ctx.taxonomies?.createTerm) return;
        const terms = await ctx.taxonomies.getTerms('athlete');
        if (terms.some((t) => t.slug === slug)) return;
        await ctx.taxonomies.createTerm('athlete', { slug, label });
        ctx.log.info('Added athlete tag', { slug });
      },
    },
  });
}
