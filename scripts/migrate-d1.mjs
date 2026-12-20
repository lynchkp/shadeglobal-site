// Applies EmDash core migrations to the production D1 database before deploy.
// Runs in Cloudflare Workers Builds, which provides CLOUDFLARE_API_TOKEN.
// The Worker can't apply them itself on the Free plan (10 ms CPU limit).
import { spawnSync } from 'node:child_process';

const ACCOUNT_ID = process.env.CLOUDFLARE_ACCOUNT_ID || '0f14fc2f9894cd4709673ec19c2bdca5';
const target = ['--d1', 'shadeglobal-site', '--account-id', ACCOUNT_ID];

function emdash(args) {
  const r = spawnSync('npx', ['emdash', 'migrate', ...args, ...target], { encoding: 'utf8' });
  process.stdout.write(r.stdout ?? '');
  process.stderr.write(r.stderr ?? '');
  return r;
}

const status = emdash(['--status']);
if (status.status !== 0) process.exit(status.status ?? 1);
const fp = (status.stdout + status.stderr).match(/Target fingerprint:\s*([0-9a-f]{64})/i)?.[1];
if (!fp) {
  console.error('Could not read the target fingerprint from the status report.');
  process.exit(1);
}
// A Worker cut off by the CPU limit mid-migration leaves the lock held.
// Only take it over once it's stale (over 2 minutes old), so a migration
// that is genuinely running isn't interrupted.
const lock = (status.stdout + status.stderr).match(/Migration lock: held since (\S+) \(id (\d+)\)/);
const takeOver = lock && Date.now() - Date.parse(lock[1]) > 2 * 60 * 1000 ? ['--take-over-lock', lock[2]] : [];
if (takeOver.length) console.log(`Taking over stale migration lock ${lock[2]} (held since ${lock[1]}).`);
const apply = emdash([...takeOver, '--expected-target-fingerprint', fp]);
process.exit(apply.status ?? 1);
