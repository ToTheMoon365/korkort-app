// The learner's read-aloud speed (SWR-APP-067), kept between app starts in
// the SQLite key-value store, as the language choice is.
import Storage from 'expo-sqlite/kv-store';

/** The speeds that the learner can choose, from 0.75 to 1.5 times in steps of 0.25. */
export const readAloudSpeeds = [0.75, 1, 1.25, 1.5] as const;
export type ReadAloudSpeed = (typeof readAloudSpeeds)[number];

/** The interface text that names each speed, with the decimal mark of the language. */
export const speedNames = {
  0.75: 'settings.speed075',
  1: 'settings.speed100',
  1.25: 'settings.speed125',
  1.5: 'settings.speed150',
} as const satisfies Record<ReadAloudSpeed, string>;

const key = 'readAloudSpeed';

/** The chosen speed, or normal speed when the learner has chosen none. */
export function readSpeed(): ReadAloudSpeed {
  const stored = Number(Storage.getItemSync(key));
  return readAloudSpeeds.find((speed) => speed === stored) ?? 1;
}

export function writeSpeed(speed: ReadAloudSpeed): void {
  Storage.setItemSync(key, String(speed));
}
