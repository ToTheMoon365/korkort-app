// The app's haptics, which the learner can turn off in Inställningar, as the
// PO asked on 2026-12-22 (D-176). The choice is kept between app starts in
// the SQLite key-value store, as the read-aloud speed is, and stays on this
// phone. Every haptic of the app goes through here, so that the choice holds
// for all of them. The app has one rule for all its pages (D-190): a choice
// clicks, every other press gives one soft thud, and what a press leads to,
// such as a right answer or a wrong code, has a haptic of its own.
import * as Haptics from 'expo-haptics';
import Storage from 'expo-sqlite/kv-store';
import { Platform } from 'react-native';

const key = 'haptics';

/** Whether the app gives haptics: on, unless the learner has turned them off. */
export function readHaptics(): boolean {
  return Storage.getItemSync(key) !== 'off';
}

export function writeHaptics(on: boolean): void {
  Storage.setItemSync(key, on ? 'on' : 'off');
}

/** The haptic of a success or an error, such as a sign-in code that was right or wrong. */
export function notificationHaptic(type: Haptics.NotificationFeedbackType): void {
  if (readHaptics()) void Haptics.notificationAsync(type);
}

/**
 * The haptic of Svara where the answer shows at once, as in practice and in
 * a check: its own feel for a right answer and a softer one for a wrong
 * answer, which is part of learning and not an error. It comes in place of
 * the button's thud. An exam simulation never tells the answer.
 */
export function answerHaptic(correct: boolean): void {
  notificationHaptic(
    correct ? Haptics.NotificationFeedbackType.Success : Haptics.NotificationFeedbackType.Warning,
  );
}

/** One beat of the phone's own haptics: by its name on Android, and by its style on iPhone. */
function beat(android: Haptics.AndroidHaptics, iphone: Haptics.ImpactFeedbackStyle): void {
  if (!readHaptics()) return;
  void (Platform.OS === 'android'
    ? Haptics.performAndroidHapticsAsync(android)
    : Haptics.impactAsync(iphone));
}

/**
 * The haptic of a choice among options, such as an answer, a language or a
 * day (SWR-APP-261): one short, crisp click, the same for every option, so
 * that it never tells in an exam whether the answer is right (SWR-APP-015,
 * D-186). Right and wrong answers in practice have two beats, so this one is
 * not mistaken for either.
 */
export function choiceHaptic(): void {
  beat(Haptics.AndroidHaptics.Keyboard_Tap, Haptics.ImpactFeedbackStyle.Rigid);
}

/**
 * The haptic of every button, icon, row and link of the app (SWR-APP-261):
 * one deep, soft thud, unlike the click of a choice, and the same on every
 * page. The PO chose it on the phone for the exam's buttons, and then for
 * the whole app (D-187, D-188, D-190).
 */
export function pressHaptic(): void {
  beat(Haptics.AndroidHaptics.Long_Press, Haptics.ImpactFeedbackStyle.Soft);
}

/** The success haptic of Svara when the coach's answer has arrived in full (SWR-APP-232). */
export function coachAnsweredHaptic(): void {
  notificationHaptic(Haptics.NotificationFeedbackType.Success);
}
