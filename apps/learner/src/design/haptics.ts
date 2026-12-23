// The app's haptics, which the learner can turn off in Inställningar, as the
// PO asked on 2026-12-22 (D-176). The choice is kept between app starts in
// the SQLite key-value store, as the read-aloud speed is, and stays on this
// phone. Every haptic of the app goes through here, so that the choice holds
// for all of them.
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
 * has haptics of its own, which never tell the answer.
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
 * The haptic of an answer in an exam simulation (SWR-APP-257, D-186): one
 * short, crisp click, the same for every option, so that it never tells
 * whether the answer is right (SWR-APP-015). Right and wrong answers in
 * practice have two beats, so this one is not mistaken for either.
 */
export function examAnswerHaptic(): void {
  beat(Haptics.AndroidHaptics.Keyboard_Tap, Haptics.ImpactFeedbackStyle.Rigid);
}

/** The haptic of Hoppa över in an exam simulation: one deep, soft thud, unlike the click of an answer. */
export function examSkipHaptic(): void {
  beat(Haptics.AndroidHaptics.Long_Press, Haptics.ImpactFeedbackStyle.Soft);
}

/**
 * The haptic of Nästa and Föregående in an exam simulation and in its review
 * (D-187): one light tick, as when a page turns, lighter than the click of an
 * answer and the thud of Hoppa över, and the same both ways.
 */
export function examStepHaptic(): void {
  beat(Haptics.AndroidHaptics.Clock_Tick, Haptics.ImpactFeedbackStyle.Light);
}

/** The success haptic of Svara when the coach's answer has arrived in full (SWR-APP-232). */
export function coachAnsweredHaptic(): void {
  notificationHaptic(Haptics.NotificationFeedbackType.Success);
}
