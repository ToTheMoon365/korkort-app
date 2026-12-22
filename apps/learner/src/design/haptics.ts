// The app's haptics, which the learner can turn off in Inställningar, as the
// PO asked on 2026-12-22 (D-176). The choice is kept between app starts in
// the SQLite key-value store, as the read-aloud speed is, and stays on this
// phone. Every haptic of the app goes through here, so that the choice holds
// for all of them.
import * as Haptics from 'expo-haptics';
import Storage from 'expo-sqlite/kv-store';

const key = 'haptics';

/** Whether the app gives haptics: on, unless the learner has turned them off. */
export function readHaptics(): boolean {
  return Storage.getItemSync(key) !== 'off';
}

export function writeHaptics(on: boolean): void {
  Storage.setItemSync(key, on ? 'on' : 'off');
}

/** A light tick for a choice, such as saving a question or picking a day. */
export function selectionHaptic(): void {
  if (readHaptics()) void Haptics.selectionAsync();
}

/** A light knock as a message leaves, such as a question to the coach (SWR-APP-232). */
export function sendHaptic(): void {
  if (readHaptics()) void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
}

/** The haptic of a success or an error, such as a sign-in code that was right or wrong. */
export function notificationHaptic(type: Haptics.NotificationFeedbackType): void {
  if (readHaptics()) void Haptics.notificationAsync(type);
}

/**
 * The haptic of Svara where the answer shows at once, as in practice and in
 * a check: its own feel for a right answer and a softer one for a wrong
 * answer, which is part of learning and not an error. An exam simulation
 * gives none, because it must not tell the answer.
 */
export function answerHaptic(correct: boolean): void {
  notificationHaptic(
    correct ? Haptics.NotificationFeedbackType.Success : Haptics.NotificationFeedbackType.Warning,
  );
}

/** The success haptic of Svara when the coach's answer has arrived in full (SWR-APP-232). */
export function coachAnsweredHaptic(): void {
  notificationHaptic(Haptics.NotificationFeedbackType.Success);
}
