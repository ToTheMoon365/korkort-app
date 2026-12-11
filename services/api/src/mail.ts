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

/**
 * The email with a sign-in code (SWR-API-009), in Swedish and then in English.
 * The code is only in the text. Scaleway keeps the subject of every email in
 * its sending records (data inventory, PD-021), and no log may hold a code
 * (SWR-API-091).
 */
export function signInCodeEmail(to: string, code: string, validMinutes: number): Email {
  return {
    to,
    subject: 'Din inloggningskod till Kortklar',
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

/** A date such as 2027-03-31 as Swedish and English readers write it: "31 mars 2027" and "31 March 2027". */
function writtenDate(isoDate: string, locale: 'sv-SE' | 'en-GB'): string {
  return new Intl.DateTimeFormat(locale, {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(`${isoDate}T00:00:00Z`));
}

/**
 * The invitation to the pilot (SWR-ADM-007), in Swedish and then in English.
 * It tells the tester where to get the app, that they sign in with the
 * address that got the invitation, and how long the invitation and the
 * access last.
 */
export function invitationEmail(
  to: string,
  invitation: { accessEndsOn: string; validDays: number; appUrl: string },
): Email {
  const { accessEndsOn, validDays, appUrl } = invitation;
  return {
    to,
    subject: 'Inbjudan att testa Kortklar',
    text: [
      'Hej!',
      '',
      'Du är inbjuden att testa Kortklar, en app för att plugga inför kunskapsprovet för körkort B.',
      '',
      `1. Ladda ned appen: ${appUrl}`,
      '2. Logga in med den här mejladressen. Appen skickar en kod till dig.',
      '',
      `Inbjudan gäller i ${String(validDays)} dagar. Du får tillgång till körkort B till och med ${writtenDate(accessEndsOn, 'sv-SE')}.`,
      '',
      '---',
      '',
      'Hello!',
      '',
      'You are invited to test Kortklar, an app for studying for the car B theory test.',
      '',
      `1. Download the app: ${appUrl}`,
      '2. Sign in with this email address. The app sends you a code.',
      '',
      `The invitation is valid for ${String(validDays)} days. You get access to car B up to and including ${writtenDate(accessEndsOn, 'en-GB')}.`,
    ].join('\n'),
  };
}
