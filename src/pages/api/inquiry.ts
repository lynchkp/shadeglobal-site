import type { APIRoute } from 'astro';
import { getRequestContext } from 'emdash';
import { env } from 'cloudflare:workers';
import { INQUIRY_TYPES, saveInquiry } from '../../lib/inquiries';
import { notifyInquiry } from '../../lib/inquiry-email';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const clip = (v: FormDataEntryValue | null, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

async function turnstileOk(secret: string, token: string, ip: string | null) {
  if (!token) return false;
  const body = new FormData();
  body.append('secret', secret);
  body.append('response', token);
  if (ip) body.append('remoteip', ip);
  const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', body });
  const out = (await res.json()) as { success?: boolean };
  return out.success === true;
}

export const POST: APIRoute = async ({ request, locals, redirect, url }) => {
  const form = await request.formData();
  const back = (q: string) => redirect(`/contact?${q}#inquiry`, 303);

  // Honeypot: people never see this field; bots fill it in.
  if (clip(form.get('website'), 200)) return back('sent=1');

  const secret = (env as Record<string, unknown>).TURNSTILE_SECRET_KEY;
  if (typeof secret === 'string' && secret) {
    const ok = await turnstileOk(secret, clip(form.get('cf-turnstile-response'), 4096), request.headers.get('CF-Connecting-IP'));
    if (!ok) return back('error=verify');
  }

  const data = {
    title: clip(form.get('name'), 200),
    email: clip(form.get('email'), 200),
    organization: clip(form.get('organization'), 200),
    phone: clip(form.get('phone'), 50),
    inquiry_type: clip(form.get('inquiry_type'), 100),
    athlete: clip(form.get('athlete'), 200),
    message: clip(form.get('message'), 5000),
    page: clip(form.get('page'), 300),
    handled: false,
  };
  if (!data.title || !EMAIL_RE.test(data.email) || !data.message) return back('error=missing');
  if (!(INQUIRY_TYPES as readonly string[]).includes(data.inquiry_type)) data.inquiry_type = 'Something else';

  // Anonymous requests get EmDash's database through the request context.
  const db = getRequestContext()?.db ?? (locals as { emdash?: { db?: unknown } }).emdash?.db;
  if (!db) return back('error=server');
  try {
    await saveInquiry(db, data);
  } catch (err) {
    console.error('[inquiry]', err);
    return back('error=server');
  }
  // Email alert after the save; it never blocks or fails the submission.
  const pending = notifyInquiry(data, url.origin);
  const ctx = (locals as { cfContext?: { waitUntil?: (p: Promise<unknown>) => void } }).cfContext;
  if (ctx?.waitUntil) ctx.waitUntil(pending);
  else await pending;
  return back('sent=1');
};
