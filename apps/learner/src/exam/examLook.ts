import { mixColours, partColours } from '../home/parts';

/** The colours of Prov, the purple of its door on Home (D-184). */
export const examLook = partColours.exam;

/** A filled bubble of the answer sheet, and the numbers of Så går det till. */
export const filledColour = mixColours(examLook.line, examLook.ink, 0.55);
