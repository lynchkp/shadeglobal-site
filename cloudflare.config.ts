import { bindings, defineConfig, exports, triggers } from 'cf/config';

// On the first deploy, `cf deploy` creates the D1 database and R2 bucket named
// here if they don't exist yet. Keep the names stable so later deploys
// reconnect to the same data.
export default defineConfig({
  worker: {
    name: 'shadeglobal-site',
    compatibilityDate: '2026-12-01',
    compatibilityFlags: ['nodejs_compat'],
    entrypoint: './src/worker.ts',
    // Imports (e.g. the WordPress import) need the Workers Paid plan.
    // Uncomment for large imports, then redeploy:
    // limits: { cpuMs: 300000 },
    triggers: [
      // Runs scheduled publishing and maintenance.
      triggers.scheduled({ schedule: '* * * * *' }),
    ],
    env: {
      DB: bindings.d1({ name: 'shadeglobal-site' }),
      MEDIA: bindings.r2({ name: 'shadeglobal-media' }),
      // Astro sessions. KV bindings are matched by ID, so it's pinned to the
      // namespace the first deploy created ("shadeglobal-site-session").
      SESSION: bindings.kv({ id: '7598d6e6600844608ab56d5004900b33' }),
      EMDASH_ROOMS: bindings.durableObject({
        worker: 'shadeglobal-site',
        exportName: 'EmDashRoom',
      }),
    },
    exports: {
      EmDashRoom: exports.durableObject({ storage: 'sqlite' }),
    },
  },
});
