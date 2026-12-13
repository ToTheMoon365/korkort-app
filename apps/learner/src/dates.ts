/** A date such as 2027-03-31, in the device's time zone. */
export function dateOf(time: Date): string {
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${String(time.getFullYear())}-${pad(time.getMonth() + 1)}-${pad(time.getDate())}`;
}
