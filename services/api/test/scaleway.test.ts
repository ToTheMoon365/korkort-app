// Email through Scaleway's Transactional Email (ADR-003), against a fake
// fetch: the tests send nothing to Scaleway.
import { describe, expect, it } from 'vitest';

import { emailRegion, scalewayMailer } from '../src/scaleway.ts';

const secretKey = '11111111-2222-3333-4444-555555555555';
const projectId = '66666666-7777-8888-9999-000000000000';

/** A fetch that records each request and answers with the response. */
function fakeFetch(answer: () => Response) {
  const requests: { url: string; init: RequestInit }[] = [];
  const fetch: typeof globalThis.fetch = (url, init = {}) => {
    requests.push({ url: url instanceof Request ? url.url : url.toString(), init });
    return Promise.resolve(answer());
  };
  return { requests, fetch };
}

const email = {
  to: 'tester@example.org',
  subject: 'Din inloggningskod till Teoriproffs',
  text: 'Din kod är 123456.\nLadda ned appen: https://example.org/app?a=1&b=2\n<Teoriproffs>',
};

describe('email through Scaleway (ADR-003)', () => {
  it('sends the email from the Paris region with the key, the project, the text and the HTML', async () => {
    const scaleway = fakeFetch(() => Response.json({ emails: [{ id: 'e1', status: 'new' }] }));
    const mailer = scalewayMailer({
      secretKey,
      projectId,
      from: 'noreply@example.org',
      fetch: scaleway.fetch,
    });

    await mailer.send(email);

    expect(emailRegion).toBe('fr-par');
    expect(scaleway.requests).toHaveLength(1);
    const [request] = scaleway.requests;
    expect(request?.url).toBe(
      'https://api.scaleway.com/transactional-email/v1alpha1/regions/fr-par/emails',
    );
    expect(request?.init.method).toBe('POST');
    expect(request?.init.headers).toEqual({
      'content-type': 'application/json',
      'x-auth-token': secretKey,
    });
    expect(request?.init.signal).toBeInstanceOf(AbortSignal);
    const sent = request?.init.body;
    if (typeof sent !== 'string') throw new Error('The request has no JSON text.');
    const body: unknown = JSON.parse(sent);
    expect(body).toEqual({
      from: { email: 'noreply@example.org', name: 'Teoriproffs' },
      to: [{ email: 'tester@example.org' }],
      subject: email.subject,
      text: email.text,
      html: expect.any(String) as unknown,
      project_id: projectId,
    });
    const html = (body as { html: string }).html;
    expect(html).toContain('Din kod är 123456.<br>\n');
    expect(html).toContain(
      '<a href="https://example.org/app?a=1&amp;b=2">https://example.org/app?a=1&amp;b=2</a>',
    );
    expect(html).toContain('&lt;Teoriproffs&gt;');
    expect(html).not.toContain('<Teoriproffs>');
  });

  it('fails with the status and Scaleway reason, without the text of the email', async () => {
    const refused = fakeFetch(() =>
      Response.json(
        { message: 'domain is not checked', type: 'invalid_arguments' },
        { status: 400 },
      ),
    );
    const mailer = scalewayMailer({
      secretKey,
      projectId,
      from: 'noreply@example.org',
      fetch: refused.fetch,
    });

    const error = await mailer.send(email).then(
      () => undefined,
      (failure: unknown) => failure,
    );

    expect(error).toBeInstanceOf(Error);
    expect((error as Error).name).toBe('EmailRefused');
    const message = (error as Error).message;
    expect(message).toBe('Scaleway refused the email with status 400: domain is not checked.');
    expect(message).not.toContain('123456');
    expect(message).not.toContain(secretKey);
  });

  it('fails with the status alone when the answer is not Scaleway JSON', async () => {
    const down = fakeFetch(() => new Response('<html>Bad gateway</html>', { status: 502 }));
    const mailer = scalewayMailer({
      secretKey,
      projectId,
      from: 'noreply@example.org',
      fetch: down.fetch,
    });

    await expect(mailer.send(email)).rejects.toThrow(
      /^Scaleway refused the email with status 502\.$/,
    );
  });
});
