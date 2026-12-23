import type { Email, Mailer } from './mail.ts';

/**
 * Scaleway's Transactional Email sends from the Paris region, where all the
 * service's personal data stays (SWR-API-080, ADR-003).
 */
export const emailRegion = 'fr-par';

/** How long the API waits for Scaleway to take an email. */
const timeoutMs = 10_000;

/** The longest part of Scaleway's reason that an error repeats. */
const maxReasonLength = 200;

export interface ScalewayMailOptions {
  /** The secret key of an API key that may only send email in the project. */
  secretKey: string;
  /** The ID of the Scaleway project that holds the checked sending domain. */
  projectId: string;
  /** The sender, an address on the checked sending domain. */
  from: string;
  /** Sends the request to Scaleway. The tests give a fake one. */
  fetch?: typeof globalThis.fetch;
}

/**
 * Sends email through Scaleway's Transactional Email (ADR-003), as text and
 * as the same text in HTML. Scaleway takes the email and delivers it later,
 * so a refusal is the only failure that the API sees. The error then gives
 * the status and Scaleway's reason, which name no code from the email
 * (SWR-API-091).
 */
export function scalewayMailer(options: ScalewayMailOptions): Mailer {
  const { secretKey, projectId, from, fetch: send = globalThis.fetch } = options;
  const url = `https://api.scaleway.com/transactional-email/v1alpha1/regions/${emailRegion}/emails`;
  return {
    async send(email: Email) {
      const response = await send(url, {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-auth-token': secretKey },
        body: JSON.stringify({
          from: { email: from, name: 'Teoriproffs' },
          to: [{ email: email.to }],
          subject: email.subject,
          text: email.text,
          html: htmlOf(email.text),
          project_id: projectId,
        }),
        signal: AbortSignal.timeout(timeoutMs),
      });
      const answer = await response.text();
      if (!response.ok) {
        const refusal = new Error(
          `Scaleway refused the email with status ${String(response.status)}${reasonOf(answer)}.`,
        );
        // The log holds the name of an error, so the name says what failed.
        refusal.name = 'EmailRefused';
        throw refusal;
      }
    },
  };
}

/** Scaleway's reason for a refusal, from the `message` of its JSON answer. */
function reasonOf(answer: string): string {
  let body: unknown;
  try {
    body = JSON.parse(answer);
  } catch {
    return '';
  }
  const message: unknown =
    typeof body === 'object' && body !== null ? Reflect.get(body, 'message') : undefined;
  return typeof message === 'string' && message !== ''
    ? `: ${message.slice(0, maxReasonLength)}`
    : '';
}

/** The text of an email as HTML, with its line breaks, and its https links as links. */
function htmlOf(text: string): string {
  const escaped = text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
  const linked = escaped.replace(/https:\/\/[^\s<]+/g, (link) => `<a href="${link}">${link}</a>`);
  return `<!DOCTYPE html><html lang="sv"><body>${linked.replaceAll('\n', '<br>\n')}</body></html>`;
}
