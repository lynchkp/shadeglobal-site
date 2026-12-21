import { definePlugin } from 'emdash';
import { env } from 'cloudflare:workers';

/**
 * Email provider for the CMS's own emails: sign-in links and user invites.
 *
 * Uses the same senders as the contact form alerts:
 *   1. Cloudflare Email Service (`EMAIL` send_email binding + INQUIRY_NOTIFY_FROM),
 *      once the domain's DNS is on Cloudflare.
 *   2. Resend, when RESEND_API_KEY is set. Until a domain is verified in
 *      Resend it sends from onboarding@resend.dev, and Resend only delivers
 *      those to the Resend account owner's own address.
 */
const e = env as Record<string, any>;
const str = (v: unknown) => (v == null ? '' : String(v));

export function createPlugin() {
  return definePlugin({
    id: 'shade-site-email',
    version: '1.0.0',
    capabilities: ['hooks.email-transport:register'],
    hooks: {
      'email:deliver': {
        exclusive: true,
        handler: async (event, ctx) => {
          const { to, cc, replyTo, subject, text, html } = event.message;
          if (e.EMAIL?.send && e.INQUIRY_NOTIFY_FROM) {
            await e.EMAIL.send({ to, cc, from: { email: str(e.INQUIRY_NOTIFY_FROM), name: 'Shade Global' }, replyTo, subject, text, html });
            return;
          }
          if (!e.RESEND_API_KEY) throw new Error('No email provider configured (RESEND_API_KEY or EMAIL binding)');
          const from = e.INQUIRY_NOTIFY_FROM ? `Shade Global <${str(e.INQUIRY_NOTIFY_FROM)}>` : 'Shade Global <onboarding@resend.dev>';
          const res = await fetch('https://api.resend.com/emails', {
            method: 'POST',
            headers: { Authorization: `Bearer ${str(e.RESEND_API_KEY)}`, 'Content-Type': 'application/json' },
            body: JSON.stringify({ from, to, cc, reply_to: replyTo, subject, text, html }),
          });
          if (!res.ok) {
            const body = (await res.text()).slice(0, 300);
            ctx.log.error('Resend rejected email', { status: res.status, body });
            throw new Error(`Resend ${res.status}: ${body}`);
          }
        },
      },
    },
  });
}
