/**
 * The one place email leaves the app.
 *
 * EmailJS is the current provider: the three values come from the environment,
 * so swapping the provider means editing only this file.
 */
export type EmailResult = { ok: boolean; reason?: 'not_configured' | 'failed' };

/**
 * EmailJS publishes these three in the browser anyway (service id, template id and
 * public key are not secrets), so they ship as defaults here. Any environment
 * variable of the same name overrides them, which is what to use if they rotate.
 */
const DEFAULTS = {
  service: 'service_13oz1bj',
  template: 'template_0bd0oa4',
  publicKey: 'ih9wDAZoDftpSn0T_',
} as const;

function config() {
  return {
    service: (process.env.EMAILJS_SERVICE_ID || DEFAULTS.service).trim(),
    template: (process.env.EMAILJS_TEMPLATE_ID || DEFAULTS.template).trim(),
    publicKey: (process.env.EMAILJS_PUBLIC_KEY || DEFAULTS.publicKey).trim(),
  };
}

export function emailConfigured(): boolean {
  const c = config();
  return Boolean(c.service && c.template && c.publicKey);
}

async function sendCode(input: {
  to: string;
  name: string;
  code: string;
  purpose: string;
}): Promise<EmailResult> {
  if (!emailConfigured()) return { ok: false, reason: 'not_configured' };

  const c = config();
  const payload = {
    service_id: c.service,
    template_id: c.template,
    user_id: c.publicKey,
    // Two sets of names on purpose: the app's own, and the names the template
    // currently in EmailJS uses (email / passcode / time). Without the aliases the
    // provider rejects the send with "The recipients address is empty".
    template_params: {
      to_email: input.to,
      to_name: input.name,
      code: input.code,
      app_name: 'Archai Partners',
      // The saved template prints the value as-is ("valid for {{...}}."), so every
      // time-shaped variable carries its own unit.
      expires_minutes: '15 minutes',
      expires_in: '15 minutes',
      expiry: '15 minutes',
      minutes: '15 minutes',
      valid_for: '15 minutes',
      duration: '15 minutes',
      purpose: input.purpose,
      email: input.to,
      passcode: input.code,
      // The saved template prints "valid for {{time}}." — the unit belongs in the value.
      time: '15 minutes',
    },
  };

  try {
    const response = await fetch('https://api.emailjs.com/api/v1.0/email/send', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!response.ok) {
      const detail = await response.text().catch(() => '');
      console.error('[email] EmailJS refused the send', response.status, detail.slice(0, 200));
      return { ok: false, reason: 'failed' };
    }
    return { ok: true };
  } catch {
    return { ok: false, reason: 'failed' };
  }
}

export function sendPasswordResetCode(input: { to: string; name: string; code: string }): Promise<EmailResult> {
  return sendCode({ ...input, purpose: 'reset' });
}

/** Sent to a partner's NEW address when an admin changes it; the change applies once the code comes back. */
export function sendEmailChangeCode(input: { to: string; name: string; code: string }): Promise<EmailResult> {
  return sendCode({ ...input, purpose: 'email_change' });
}
