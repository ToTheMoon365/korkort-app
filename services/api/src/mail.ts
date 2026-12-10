/** An email that the API sends. */
export interface Email {
  to: string;
  subject: string;
  text: string;
}

/**
 * Sends email. The service will send through Scaleway's Transactional Email
 * (ADR-003), and the tests keep the emails in a mailbox in memory.
 */
export interface Mailer {
  send(email: Email): Promise<void>;
}

/** The email with a sign-in code (SWR-API-009), in Swedish and then in English. */
export function signInCodeEmail(to: string, code: string, validMinutes: number): Email {
  return {
    to,
    subject: `Din inloggningskod: ${code}`,
    text: [
      `Din inloggningskod till Kortklar är ${code}.`,
      `Den gäller i ${String(validMinutes)} minuter och kan användas en gång.`,
      '',
      `Your Kortklar sign-in code is ${code}.`,
      `It is valid for ${String(validMinutes)} minutes and can be used once.`,
      '',
      'Om du inte bad om koden kan du bortse från mejlet.',
      'If you did not ask for the code, you can ignore this email.',
    ].join('\n'),
  };
}
