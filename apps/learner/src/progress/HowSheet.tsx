// Så räknar vi (SWR-APP-295, D-200): what the likely score and the chance to
// pass rest on, and why the learner is provklar at nine times of ten, in a
// sheet from the quiet link at the end of Framsteg.
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { AppText } from '../design/AppText';
import { useFit } from '../design/fit';
import { Sheet } from '../design/Sheet';
import { colours, fontSizes, partSizes } from '../design/tokens';

export function HowSheet({
  open,
  passMark,
  onClose,
}: {
  open: boolean;
  passMark: number;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const fit = useFit();
  const answers = [
    { name: t('progress.how.answers'), line: t('progress.how.answersLine') },
    { name: t('exam.page.exams'), line: t('progress.how.examsLine') },
    { name: t('progress.how.why'), line: t('progress.how.whyLine', { passMark }) },
  ];
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={t('progress.how.title')}
      action={{ label: t('progress.area.close'), onPress: onClose, testID: 'progress-how-close' }}
      testID="progress-how-sheet"
    >
      <View
        style={[
          styles.card,
          {
            marginTop: 12 * fit,
            borderRadius: 20 * fit,
            paddingVertical: 4 * fit,
            paddingHorizontal: 16 * fit,
          },
        ]}
      >
        {answers.map(({ name, line }, index) => (
          <View
            key={name}
            accessible
            style={[{ paddingVertical: 12 * fit }, index > 0 && styles.line]}
          >
            <AppText style={styles.name}>{name}</AppText>
            <AppText style={[styles.text, { marginTop: fit }]}>{line}</AppText>
          </View>
        ))}
      </View>
      <AppText style={[styles.note, { marginTop: 14 * fit }]}>{t('progress.how.note')}</AppText>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colours.surface,
    boxShadow: '0 1px 2px rgba(30, 42, 59, 0.05), 0 8px 22px rgba(30, 42, 59, 0.07)',
  },
  line: {
    borderTopWidth: 1,
    borderTopColor: '#f0ebe3',
  },
  name: {
    fontSize: fontSizes.body,
    lineHeight: 22,
    fontWeight: '600',
  },
  text: {
    color: colours.mutedText,
    fontSize: partSizes.moment,
  },
  note: {
    color: colours.mutedText,
    fontSize: fontSizes.small,
  },
});
