// The API's admin functions, as the business owner's scripts call them
// (ADR-001). Every call sends the session of a staff account (SYS-149).
import type {
  CoachCostView,
  CrashFreeWeek,
  EntitlementView,
  ErrorReportView,
  InvitationView,
  MetricsPeriod,
  PriceView,
  StopReasonSummary,
  SurveyResults,
  SurveySummary,
  UpdateSummary,
} from '@teoriproffs/api';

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

export interface InvitationResult {
  sent: InvitationView[];
  failed: { email: string; error: string }[];
}

export interface AdminClientOptions {
  /** The address of the API, such as https://api.teoriproffs.se. */
  apiUrl: string;
  /** The session token of the staff account. */
  token?: string;
  fetch?: Fetch;
}

export function adminClient({ apiUrl, token, fetch: send = fetch }: AdminClientOptions) {
  async function call<T>(
    method: 'GET' | 'POST',
    route: string,
    body?: object,
    accepted: readonly number[] = [200],
  ): Promise<T> {
    const headers: Record<string, string> = { 'content-type': 'application/json' };
    if (token !== undefined) headers.authorization = `Bearer ${token}`;
    const response = await send(new URL(route, apiUrl).toString(), {
      method,
      headers,
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
    const data: unknown = await response.json().catch(() => null);
    if (!accepted.includes(response.status)) {
      throw new AdminError(
        explanationIn(data) ?? `The API answered with status ${String(response.status)}.`,
        response.status,
      );
    }
    return data as T;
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
    /** Creates a survey from its name, questions, last day and group (SWR-ADM-013). */
    async createSurvey(survey: object): Promise<SurveySummary> {
      const route = '/api/admin/surveys';
      return (await call<{ survey: SurveySummary }>('POST', route, survey, [201])).survey;
    },
    /** The surveys, the newest first, with their replies. */
    async surveys(): Promise<SurveySummary[]> {
      return (await call<{ surveys: SurveySummary[] }>('GET', '/api/admin/surveys')).surveys;
    },
    /** The answers to each question of a survey (SWR-ADM-014). */
    async surveyResults(id: string): Promise<SurveyResults> {
      return call<SurveyResults>('GET', `/api/admin/surveys/${encodeURIComponent(id)}`);
    },
    /** Closes a survey, so that the app no longer shows it. */
    async closeSurvey(id: string): Promise<SurveySummary> {
      const route = `/api/admin/surveys/${encodeURIComponent(id)}/close`;
      return (await call<{ survey: SurveySummary }>('POST', route)).survey;
    },
    /** The reasons for stopping with the count of each and the free texts (SWR-ADM-015). */
    async stopReasons(): Promise<StopReasonSummary> {
      return call<StopReasonSummary>('GET', '/api/admin/stop-reasons');
    },
    /** Publishes a signed update of the app with its new files (SWR-API-100, SWR-API-101). */
    async publishUpdate(update: {
      platform: string;
      storeSchema: number;
      manifest: string;
      signature: string;
      rollbackOf?: string;
      files: { key: string; content: string }[];
    }): Promise<UpdateSummary> {
      return (await call<{ update: UpdateSummary }>('POST', '/api/admin/updates', update, [201]))
        .update;
    },
    /** The app's updates, the newest first. */
    async updates(): Promise<UpdateSummary[]> {
      return (await call<{ updates: UpdateSummary[] }>('GET', '/api/admin/updates')).updates;
    },
    /** An update with the text of its manifest. */
    async updateWithManifest(id: string): Promise<{ update: UpdateSummary; manifest: string }> {
      return call('GET', `/api/admin/updates/${encodeURIComponent(id)}`);
    },
    /** The AI cost of the month, the cap, the share used and the daily limit (SWR-ADM-003). */
    async coachCosts(): Promise<CoachCostView> {
      return call<CoachCostView>('GET', '/api/admin/coach');
    },
    /** The price of every package and country bundle for each access period (SWR-ADM-016). */
    async prices(): Promise<PriceView[]> {
      return (await call<{ prices: PriceView[] }>('GET', '/api/admin/prices')).prices;
    },
    /** Sets the price with VAT, in öre, of a package or a bundle for an access period (SWR-ADM-016). */
    async setPrice(price: { product: string; months: number; amount: number }): Promise<PriceView> {
      return (await call<{ price: PriceView }>('POST', '/api/admin/prices', price)).price;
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
    /**
     * The daily product metrics from one day to another, by default the 30
     * days up to yesterday in Sweden (SWR-ADM-010).
     */
    async metrics(from?: string, to?: string): Promise<MetricsPeriod> {
      const query = new URLSearchParams();
      if (from !== undefined) query.set('from', from);
      if (to !== undefined) query.set('to', to);
      const search = query.size === 0 ? '' : `?${query.toString()}`;
      return call<MetricsPeriod>('GET', `/api/admin/metrics${search}`);
    },
  };
}

export type AdminClient = ReturnType<typeof adminClient>;
