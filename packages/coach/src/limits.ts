/** The daily number of coach questions per learner until the business owner sets another (SWR-AI-009, D-042). */
export const defaultDailyLimit = 20;

const swedishDate = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Europe/Stockholm',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

/**
 * The calendar day in Swedish time, such as 2027-03-28, by which the gateway
 * counts the learner's questions (SWR-AI-009). The day follows summer time,
 * so it starts at 23:00 UTC in winter and at 22:00 UTC in summer.
 */
export function swedishDay(at: Date): string {
  const part = (type: Intl.DateTimeFormatPartTypes) =>
    swedishDate.formatToParts(at).find((each) => each.type === type)?.value ?? '';
  return `${part('year')}-${part('month')}-${part('day')}`;
}

/** The calendar month in Swedish time, such as 2027-03, by which the gateway adds up the cost (SWR-AI-011). */
export function swedishMonth(at: Date): string {
  return swedishDay(at).slice(0, 7);
}

/** The number of questions that the learner has left today (SWR-AI-010). */
export function questionsLeft(asked: number, dailyLimit: number): number {
  return Math.max(0, dailyLimit - asked);
}
