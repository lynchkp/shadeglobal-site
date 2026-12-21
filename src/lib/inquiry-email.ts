import { env } from 'cloudflare:workers';

/**
 * Emails a new contact-form inquiry to the people who handle them.
 *
 * Configuration lives in Worker secrets (Cloudflare dashboard → Workers →
 * shadeglobal-site → Settings → Variables and Secrets), not in the repo:
 *   INQUIRY_NOTIFY_TO   comma-separated recipient addresses (required)
 *   INQUIRY_NOTIFY_FROM sender address (optional, see below)
 *
 * Delivery, first one available wins:
 *   1. Cloudflare Email Service via an `EMAIL` send_email binding. Needs the
 *      sending domain on Cloudflare DNS; INQUIRY_NOTIFY_FROM must use it.
 *   2. Resend (https://resend.com) when RESEND_API_KEY is set. Without a
 *      verified domain it sends from onboarding@resend.dev, which Resend only
 *      delivers to the Resend account's own email address (fine for testing).
 *
 * Never throws. Returns a short status that is stored on the inquiry, so a
 * failed alert can be diagnosed from the admin.
 */
type Inquiry = Record<string, unknown>;

const e = env as Record<string, any>;
const str = (v: unknown) => (typeof v === 'string' ? v : v == null ? '' : String(v));
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

function compose(d: Inquiry, adminUrl: string) {
  const rows: [string, string][] = [
    ['Name', str(d.title)],
    ['Email', str(d.email)],
    ['Organization', str(d.organization)],
    ['Phone', str(d.phone)],
    ['Inquiry type', str(d.inquiry_type)],
    ['Athlete', str(d.athlete)],
    ['Sent from page', str(d.page)],
  ].filter(([, v]) => v) as [string, string][];
  const message = str(d.message);
  const subject = `New inquiry: ${str(d.inquiry_type) || 'Contact form'}${d.athlete ? ` (${str(d.athlete)})` : ''} from ${str(d.title)}`;
  const text = [...rows.map(([k, v]) => `${k}: ${v}`), '', message, '', `All inquiries: ${adminUrl}`].join('\n');
  const html = `<div style="font-family:Arial,sans-serif;font-size:15px;color:#16181b;line-height:1.5">
<p style="margin:0 0 16px">A new inquiry came in through the Shade Global website.</p>
<table style="border-collapse:collapse;margin-bottom:16px">${rows
    .map(([k, v]) => `<tr><td style="padding:4px 16px 4px 0;color:#6b6c6e;vertical-align:top">${esc(k)}</td><td style="padding:4px 0">${esc(v)}</td></tr>`)
    .join('')}</table>
<div style="white-space:pre-wrap;border-left:3px solid #01a1dd;padding:8px 0 8px 14px;margin-bottom:20px">${esc(message)}</div>
<p style="margin:0"><a href="${esc(adminUrl)}" style="color:#0077a8">See all inquiries in the admin</a> · Reply to this email to answer ${esc(str(d.title))} directly.</p>
</div>`;
  return { subject, text, html };
}

export async function notifyInquiry(d: Inquiry, siteOrigin: string): Promise<string> {
  const to = str(e.INQUIRY_NOTIFY_TO).split(',').map((s) => s.trim()).filter(Boolean);
  if (!to.length) return 'not sent: INQUIRY_NOTIFY_TO is not set';
  const { subject, text, html } = compose(d, `${siteOrigin}/_emdash/admin/content/inquiries`);
  const replyTo = str(d.email);
  try {
    if (e.EMAIL?.send && e.INQUIRY_NOTIFY_FROM) {
      await e.EMAIL.send({ to, from: { email: str(e.INQUIRY_NOTIFY_FROM), name: 'Shade Global website' }, replyTo, subject, text, html });
      return `sent via Cloudflare to ${to.length} recipient(s)`;
    }
    if (e.RESEND_API_KEY) {
      const from = e.INQUIRY_NOTIFY_FROM ? `Shade Global website <${str(e.INQUIRY_NOTIFY_FROM)}>` : 'Shade Global website <onboarding@resend.dev>';
      const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: { Authorization: `Bearer ${str(e.RESEND_API_KEY)}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ from, to, reply_to: replyTo, subject, text, html }),
      });
      if (!res.ok) {
        const why = (await res.text()).slice(0, 300);
        console.error('[inquiry email] Resend', res.status, why);
        return `failed: Resend ${res.status} ${why}`;
      }
      return `sent via Resend to ${to.length} recipient(s)`;
    }
    console.warn('[inquiry email] INQUIRY_NOTIFY_TO is set but no email provider is configured');
    return 'not sent: no email provider configured (RESEND_API_KEY or EMAIL binding)';
  } catch (err) {
    console.error('[inquiry email]', err);
    return `failed: ${String(err).slice(0, 300)}`;
  }
}
