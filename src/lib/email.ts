/**
 * The one place email leaves the app.
 *
 * EmailJS is the current provider: the three values come from the environment,
 * so swapping the provider means editing only this file.
 */
export type EmailResult = { ok: boolean; reason?: 'not_configured' | 'failed' };

export function emailConfigured(): boolean {
  return Boolean(
    (process.env.EMAILJS_SERVICE_ID || '').trim() &&
      (process.env.EMAILJS_TEMPLATE_ID || '').trim() &&
      (process.env.EMAILJS_PUBLIC_KEY || '').trim()
  );
}

export async function sendPasswordResetCode(input: {
  to: string;
  name: string;
  code: string;
}): Promise<EmailResult> {
  if (!emailConfigured()) return { ok: false, reason: 'not_configured' };

  const payload = {
    service_id: (process.env.EMAILJS_SERVICE_ID || '').trim(),
    template_id: (process.env.EMAILJS_TEMPLATE_ID || '').trim(),
    user_id: (process.env.EMAILJS_PUBLIC_KEY || '').trim(),
    template_params: {
      to_email: input.to,
      to_name: input.name,
      code: input.code,
      app_name: 'Archai Partners',
      expires_minutes: '15',
    },
  };

  try {
    const response = await fetch('https://api.emailjs.com/api/v1.0/email/send', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(payload),
    });
    return { ok: response.ok, reason: response.ok ? undefined : 'failed' };
  } catch {
    return { ok: false, reason: 'failed' };
  }
}
