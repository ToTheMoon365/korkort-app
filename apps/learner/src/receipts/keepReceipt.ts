import { File, Paths } from 'expo-file-system';
import { printToFileAsync } from 'expo-print';
import { shareAsync } from 'expo-sharing';

import { page } from './receiptFile';

/**
 * Makes a PDF of a page of HTML and hands it to the phone, whose own sheet
 * saves, sends or prints it (SWR-APP-330). The file lies in the app's cache,
 * which the phone clears, since the app that takes it may read it later.
 *
 * The print gives the file's content too, because Expo Go on Android keeps
 * its own copy where no app inside it may read.
 */
export async function keepAsPdf(html: string, name: string, title: string): Promise<void> {
  const { base64 } = await printToFileAsync({ html, ...page, base64: true });
  if (base64 === undefined) throw new Error('The print gave no file.');
  const file = new File(Paths.cache, `${name}.pdf`);
  await file.write(base64, { encoding: 'base64' });
  await shareAsync(file.uri, {
    mimeType: 'application/pdf',
    UTI: 'com.adobe.pdf',
    dialogTitle: title,
  });
}
