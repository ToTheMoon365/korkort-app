// The patterns match digits in every script, because a learner who writes
// Arabic may write a phone number as ٠٧٠١٢٣٤٥٦٧.

/** What replaces a contact detail in a learner's text. The instructions tell the model what it means. */
export const removedDetail = '[removed]';

/** An email address, without the punctuation after it. */
const emailAddress = /[^\s@<>()[\],;:"']+@[^\s@<>()[\],;:"']+\.[\p{L}\p{N}]+/gu;

/**
 * A Swedish personal identity number or coordination number, with or
 * without the century and the separator: 19850709-1234, 850709-1234,
 * 850709+1234 or 8507091234. The digits are not checked further, because
 * removing a number too many costs less than sending one.
 */
const identityNumber = /(?<!\p{Nd})(?:\p{Nd}{2})?\p{Nd}{6}[-+ ]?\p{Nd}{4}(?!\p{Nd})/gu;

/**
 * A run that may be a phone number: it starts with +, 0 or a parenthesis,
 * and has digits, spaces, hyphens, slashes and parentheses. It is removed
 * when it has 7 to 15 digits, as Swedish and international numbers have,
 * for example 070-123 45 67, 08-123 456 78 or +46 70 123 45 67.
 */
const possiblePhoneNumber = /(?<![\p{Nd}+])\(?(?:\+|[0\u0660\u06F0])[\p{Nd}\s\-()/]{5,}\p{Nd}/gu;

function isPhoneNumber(run: string): boolean {
  const digits = run.replace(/\P{Nd}/gu, '').length;
  return digits >= 7 && digits <= 15;
}

/**
 * Replaces email addresses, phone numbers and Swedish identity numbers in a
 * learner's text with a placeholder before the text goes to the model
 * (SWR-AI-023). The learner's name and other free text stay, because no
 * pattern finds them reliably. Applying it again changes nothing.
 */
export function removeContactDetails(text: string): string {
  return text
    .replace(emailAddress, removedDetail)
    .replace(identityNumber, removedDetail)
    .replace(possiblePhoneNumber, (run) => (isPhoneNumber(run) ? removedDetail : run));
}
