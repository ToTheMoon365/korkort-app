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
    subject: 'Din inloggningskod till Teoriproffs',
    text: [
      `Din inloggningskod till Teoriproffs är ${code}.`,
      `Den gäller i ${String(validMinutes)} minuter och kan användas en gång.`,
      '',
      `Your Teoriproffs sign-in code is ${code}.`,
      `It is valid for ${String(validMinutes)} minutes and can be used once.`,
      '',
      'Om du inte bad om koden kan du bortse från mejlet.',
      'If you did not ask for the code, you can ignore this email.',
    ].join('\n'),
  };
}

/**
 * The email with the code that confirms a new address (SWR-API-015), in
 * Swedish and then in English. It goes to the new address, and the code is
 * only in the text, as in the email with a sign-in code.
 */
export function emailChangeCodeEmail(to: string, code: string, validMinutes: number): Email {
  return {
    to,
    subject: 'Bekräfta din nya e-postadress i Teoriproffs',
    text: [
      `Din kod för att byta till den här e-postadressen i Teoriproffs är ${code}.`,
      `Den gäller i ${String(validMinutes)} minuter och kan användas en gång.`,
      '',
      `Your code to change to this email address in Teoriproffs is ${code}.`,
      `It is valid for ${String(validMinutes)} minutes and can be used once.`,
      '',
      'Om du inte bad om koden kan du bortse från mejlet.',
      'If you did not ask for the code, you can ignore this email.',
    ].join('\n'),
  };
}

/**
 * The notice to the old address once the learner has changed it
 * (SWR-API-015), in Swedish and then in English. It does not name the new
 * address, so that the old mailbox does not learn where the account went.
 */
export function emailChangedNotice(to: string): Email {
  return {
    to,
    subject: 'Din e-postadress i Teoriproffs är ändrad',
    text: [
      'E-postadressen för ditt konto i Teoriproffs är ändrad. Du loggar nu in med den nya adressen.',
      'Om det inte var du som ändrade den, kontakta den som bjöd in dig till piloten.',
      '',
      'The email address of your Teoriproffs account has been changed. You now sign in with the new address.',
      'If you did not change it, contact the person who invited you to the pilot.',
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
    subject: 'Inbjudan att testa Teoriproffs',
    text: [
      'Hej!',
      '',
      'Du är inbjuden att testa Teoriproffs, en app för att plugga inför kunskapsprovet för körkort B.',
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
      'You are invited to test Teoriproffs, an app for studying for the car B theory test.',
      '',
      `1. Download the app: ${appUrl}`,
      '2. Sign in with this email address. The app sends you a code.',
      '',
      `The invitation is valid for ${String(validDays)} days. You get access to car B up to and including ${writtenDate(accessEndsOn, 'en-GB')}.`,
    ].join('\n'),
  };
}

/** A sum in US dollars, such as $28.80. */
function dollars(amount: number): string {
  return `$${amount.toFixed(2)}`;
}

/**
 * The warning to the business owner that the month's AI cost has reached
 * 80% of the cap (SWR-AI-014), in Swedish and then in English. It holds
 * only the sums, which the admin shows as well (SWR-ADM-003).
 */
export function capWarningEmail(
  to: string,
  warning: { month: string; cost: number; monthlyCap: number },
): Email {
  const { month, cost, monthlyCap } = warning;
  const share = `${String(Math.round((cost / monthlyCap) * 100))} %`;
  return {
    to,
    subject: 'Teoriproffs: AI-kostnaden har nått 80 % av taket',
    text: [
      `AI-kostnaden för ${month} är ${dollars(cost)} av taket ${dollars(monthlyCap)} (${share}), i US-dollar före moms.`,
      'Coachen slutar svara när kostnaden når taket, till nästa månad eller tills du höjer taket:',
      'pnpm admin coach-cap <dollar>',
      '',
      `The AI cost of ${month} is ${dollars(cost)} of the cap of ${dollars(monthlyCap)} (${share}), in US dollars before VAT.`,
      'The coach stops answering when the cost reaches the cap, until the next month or until you raise the cap:',
      'pnpm admin coach-cap <dollars>',
    ].join('\n'),
  };
}
