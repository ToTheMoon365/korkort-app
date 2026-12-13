// The API's admin functions, as the business owner's scripts call them
// (ADR-001). Every call sends the session of a staff account (SYS-149), which
// a code from the staff member's authenticator app confirms (SWR-API-088).
import type {
  CoachCostView,
  CrashFreeWeek,
  EntitlementView,
  ErrorReportView,
  InvitationView,
} from '@kortklar/api';

/** The part of `fetch` that the client uses, so that the tests can pass the API itself. */
export type Fetch = (url: string, init: RequestInit) => Promise<Response>;

/** An answer from the API that was not a success, with the API's explanation. */
export class AdminError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'AdminError';
    this.status = status;
  }
}

/** The reason in a refusal: `error` from the admin routes, or `message` from sign-in. */
function explanationIn(data: unknown): string | undefined {
  if (typeof data !== 'object' || data === null) return undefined;
  if ('error' in data && typeof data.error === 'string') return data.error;
  if ('message' in data && typeof data.message === 'string') return data.message;
  return undefined;
}

/** Whether the API asks for a code from the authenticator app (SWR-API-088). */
function asksForCode(status: number, data: unknown): boolean {
  return (
    status === 403 &&
    typeof data === 'object' &&
    data !== null &&
    'twoFactor' in data &&
    data.twoFactor === 'required'
  );
}

export interface InvitationResult {
  sent: InvitationView[];
  failed: { email: string; error: string }[];
}

export interface AdminClientOptions {
  /** The address of the API, such as https://api.kortklar.se. */
  apiUrl: string;
  /** The session token of the staff account. */
  token?: string;
  fetch?: Fetch;
  /**
   * Asks for the code from the staff member's authenticator app, when the
   * confirmation of the session has expired (SWR-API-088, ADR-012).
   */
  askCode?: () => Promise<string>;
}

interface Answer {
  status: number;
  data: unknown;
}

export function adminClient({ apiUrl, token, fetch: send = fetch, askCode }: AdminClientOptions) {
  async function request(method: 'GET' | 'POST', route: string, body?: object): Promise<Answer> {
    const headers: Record<string, string> = { 'content-type': 'application/json' };
    if (token !== undefined) headers.authorization = `Bearer ${token}`;
    const response = await send(new URL(route, apiUrl).toString(), {
      method,
      headers,
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
    return { status: response.status, data: await response.json().catch(() => null) };
  }

  function refusal({ status, data }: Answer): AdminError {
    return new AdminError(
      explanationIn(data) ?? `The API answered with status ${String(status)}.`,
      status,
    );
  }

  /** Confirms the session with a code from the authenticator app (SWR-API-088). */
  async function confirmTwoFactor(code: string): Promise<void> {
    const answer = await request('POST', '/api/admin/two-factor', { code: code.trim() });
    if (answer.status !== 200) throw refusal(answer);
  }

  async function call<T>(
    method: 'GET' | 'POST',
    route: string,
    body?: object,
    accepted: readonly number[] = [200],
  ): Promise<T> {
    let answer = await request(method, route, body);
    if (askCode !== undefined && asksForCode(answer.status, answer.data)) {
      // The confirmation has expired: one code from the app, then the same call again.
      await confirmTwoFactor(await askCode());
      answer = await request(method, route, body);
    }
    if (!accepted.includes(answer.status)) throw refusal(answer);
    return answer.data as T;
  }

  return {
    /** Asks the API to send a sign-in code to the staff member's address. */
    async requestCode(email: string): Promise<void> {
      await call('POST', '/api/auth/email-otp/send-verification-otp', { email, type: 'sign-in' });
    },
    /** Signs in with the code from the email, and returns the session token. */
    async signIn(email: string, code: string): Promise<string> {
      const { token: session } = await call<{ token: string }>(
        'POST',
        '/api/auth/sign-in/email-otp',
        { email, otp: code },
      );
      return session;
    },
    confirmTwoFactor,
    /** Invites the addresses and sends the invitations (SWR-ADM-007). */
    invite(emails: readonly string[], accessEndsOn: string): Promise<InvitationResult> {
      // 502 means that the email service refused every address.
      return call('POST', '/api/admin/invitations', { emails, accessEndsOn }, [201, 502]);
    },
    /** Every invitation with its state (SWR-ADM-008). */
    async invitations(): Promise<InvitationView[]> {
      return (await call<{ invitations: InvitationView[] }>('GET', '/api/admin/invitations'))
        .invitations;
    },
    /** The entitlements of the account with the address. */
    async entitlements(email: string): Promise<EntitlementView[]> {
      const route = `/api/admin/entitlements?email=${encodeURIComponent(email)}`;
      return (await call<{ entitlements: EntitlementView[] }>('GET', route)).entitlements;
    },
    /** Ends given access before its end date (SWR-ADM-026). */
    async endEntitlement(id: string): Promise<EntitlementView> {
      const route = `/api/admin/entitlements/${encodeURIComponent(id)}/end`;
      return (await call<{ entitlement: EntitlementView }>('POST', route)).entitlement;
    },
    /** Moves a tester's account to a new address, and ends its device sessions (SWR-ADM-009). */
    async moveAccount(from: string, to: string): Promise<{ email: string; endedSessions: number }> {
      return (
        await call<{ moved: { email: string; endedSessions: number } }>(
          'POST',
          '/api/admin/accounts/move',
          { from, to },
        )
      ).moved;
    },
    /** The error reports, the newest first (SWR-ADM-004). */
    async errorReports(): Promise<ErrorReportView[]> {
      return (await call<{ reports: ErrorReportView[] }>('GET', '/api/admin/error-reports'))
        .reports;
    },
    /** Sets an error report to accepted, rejected or fixed (SWR-ADM-005). */
    async setReportState(id: string, state: string): Promise<ErrorReportView> {
      const route = `/api/admin/error-reports/${encodeURIComponent(id)}/state`;
      return (await call<{ report: ErrorReportView }>('POST', route, { state })).report;
    },
    /** The AI cost of the month, the cap, the share used and the daily limit (SWR-ADM-003). */
    async coachCosts(): Promise<CoachCostView> {
      return call<CoachCostView>('GET', '/api/admin/coach');
    },
    /** Sets the daily limit of coach questions or the monthly cap (SWR-ADM-001, SWR-ADM-002). */
    async setCoachLimits(limits: {
      dailyLimit?: number;
      monthlyCap?: number;
    }): Promise<CoachCostView> {
      return call<CoachCostView>('POST', '/api/admin/coach/limits', limits);
    },
    /** The app sessions of the week that holds the date, and the share without a crash (SWR-API-075). */
    async crashFree(date?: string): Promise<CrashFreeWeek> {
      const query = date === undefined ? '' : `?week=${encodeURIComponent(date)}`;
      return call<CrashFreeWeek>('GET', `/api/admin/crash-free${query}`);
    },
  };
}

export type AdminClient = ReturnType<typeof adminClient>;
