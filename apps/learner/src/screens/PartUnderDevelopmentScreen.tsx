import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet, View } from 'react-native';

import { BookBar } from '../book/BookBar';
import { AppText } from '../design/AppText';
import { Fit, useFit } from '../design/fit';
import { colours, fontSizes, pageMargin, partSizes } from '../design/tokens';
import { PartDrawing } from '../home/PartDrawing';
import { coloursOf, isUnderDevelopment, type PartUnderDevelopment } from '../home/parts';
import { useLanguage } from '../i18n/LanguageProvider';

/**
 * S42: the page of a part that the app does not have yet (D-161). Its door
 * on Home leads here, so that the learner sees every part that is coming and
 * always gets back: the part's tag next to the back button, as on every page
 * of a part, its drawing, Under utveckling and what the part will hold.
 */
export function PartUnderDevelopmentScreen() {
  const { part } = useLocalSearchParams<{ part?: string }>();
  if (part === undefined || !isUnderDevelopment(part)) return <Redirect href="/" />;
  return (
    <Fit>
      <UnderDevelopment part={part} />
    </Fit>
  );
}

function UnderDevelopment({ part }: { part: PartUnderDevelopment }) {
  const { t } = useTranslation();
  const { direction } = useLanguage();
  const router = useRouter();
  const fit = useFit();
  const look = coloursOf(part);
  return (
    <View style={[styles.screen, { direction }]} testID="under-development">
      <BookBar
        kind="back"
        scrolled={false}
        onPress={() => {
          if (router.canGoBack()) router.back();
          else router.replace('/');
        }}
      >
        <View
          style={[
            styles.tag,
            {
              backgroundColor: look.pill,
              height: 28 * fit,
              borderRadius: 14 * fit,
              paddingHorizontal: 12 * fit,
            },
          ]}
          testID="part-tag"
        >
          <AppText style={[styles.tagText, { color: look.ink }]}>{t(`home.parts.${part}`)}</AppText>
        </View>
      </BookBar>
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingHorizontal: pageMargin * fit, paddingTop: 14 * fit, gap: 16 * fit },
        ]}
      >
        <View style={[styles.art, { width: 96 * fit, height: 96 * fit, borderRadius: 26 * fit }]}>
          <PartDrawing part={part} size={96 * fit} />
        </View>
        <AppText accessibilityRole="header" style={styles.title}>
          {t('home.soon.title')}
        </AppText>
        <AppText style={styles.line} testID="under-development-line">
          {t(`home.soon.${part}`)}
        </AppText>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colours.background,
  },
  tag: {
    justifyContent: 'center',
  },
  tagText: {
    fontSize: fontSizes.small,
    fontWeight: '600',
  },
  content: {
    alignItems: 'flex-start',
  },
  art: {
    overflow: 'hidden',
    backgroundColor: colours.surface,
  },
  title: {
    fontSize: partSizes.page,
    fontWeight: '600',
    color: colours.text,
  },
  line: {
    fontSize: partSizes.lesson,
    color: colours.mutedText,
  },
});
