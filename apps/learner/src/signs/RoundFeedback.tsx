// What rises from the foot after an answer about a road sign (S19, D-196),
// in the colour of right or wrong as in practice (S08): after a right answer,
// what the sign means and the law behind it, and after a wrong one, the sign
// that the learner chose beside the right one, each with what it means
// (SWR-APP-046).
import type { Provision } from '@teoriproffs/content-schema';
import type { StoredRoadSign } from '@teoriproffs/local-store';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';

import { RightMark, WrongMark } from '../design/AnswerMarks';
import { AppText } from '../design/AppText';
import { ContentText } from '../design/ContentText';
import { useFit } from '../design/fit';
import { RisingFeedback } from '../design/RisingFeedback';
import { colours, pageMargin, spacing } from '../design/tokens';
import { partColours } from '../home/parts';
import { textIn } from '../i18n/contentText';
import type { Language } from '../i18n/languages';
import { ProvisionSheet } from '../practice/AnswerSheets';
import { LawLink } from '../practice/LawLink';
import { provisionsOf } from '../practice/legalBasis';

import { SignPair } from './SignPair';

const look = partColours.signs;

interface RoundFeedbackProps {
  sign: StoredRoadSign;
  /** The sign that the learner answered with. */
  chosen: StoredRoadSign;
  language: Language;
  provisions: readonly Provision[];
  /** The height of the foot, which stands on the panel's ground. */
  footerHeight: number;
  /** Tells the screen how high the panel is, with the foot, so that the question can scroll above it. */
  onHeight: (height: number) => void;
}

export function RoundFeedback({
  sign,
  chosen,
  language,
  provisions,
  footerHeight,
  onHeight,
}: RoundFeedbackProps) {
  const { t } = useTranslation();
  const fit = useFit();
  const window = useWindowDimensions();
  const [lawOpen, setLawOpen] = useState(false);
  const right = sign.id === chosen.id;
  const meaning = textIn(sign.meaning, language);
  return (
    <>
      <RisingFeedback
        onHeight={onHeight}
        style={[
          styles.panel,
          right ? styles.right : styles.wrong,
          {
            paddingBottom: footerHeight,
            borderTopStartRadius: spacing.l * fit,
            borderTopEndRadius: spacing.l * fit,
          },
        ]}
        testID="round-feedback"
      >
        {/* With a large text size, the feedback scrolls in at most half the screen. */}
        <ScrollView
          style={{ maxHeight: window.height / 2 }}
          contentContainerStyle={{
            paddingTop: 20 * fit,
            paddingHorizontal: pageMargin * fit,
            paddingBottom: right ? 0 : spacing.s * fit,
          }}
        >
          <View accessibilityLiveRegion="polite" style={[styles.head, { gap: 10 * fit }]}>
            {right ? <RightMark /> : <WrongMark />}
            <AppText
              accessibilityRole="header"
              style={[styles.title, { color: right ? colours.correct : colours.incorrect }]}
            >
              {t(right ? 'book.right' : 'book.notQuite')}
            </AppText>
          </View>
          {right ? (
            <>
              <ContentText
                language={meaning.language}
                style={[styles.meaning, { marginTop: 8 * fit }]}
                testID="round-meaning"
              >
                {meaning.text}
              </ContentText>
              <LawLink
                sources={sign.sources}
                provisions={provisions}
                ink={look.ink}
                onOpen={() => {
                  setLawOpen(true);
                }}
              />
            </>
          ) : (
            <SignPair
              signs={[
                {
                  sign: chosen,
                  label: { text: t('signs.round.youChose'), colour: colours.incorrect },
                },
                {
                  sign,
                  label: { text: t('practice.correctOption'), colour: colours.correct },
                },
              ]}
              language={language}
              ground="rgba(255, 255, 255, 0.8)"
              testID="round-pair"
            />
          )}
        </ScrollView>
      </RisingFeedback>
      <ProvisionSheet
        provisions={lawOpen ? provisionsOf(sign.sources, provisions) : []}
        look={look}
        onClose={() => {
          setLawOpen(false);
        }}
      />
    </>
  );
}

const styles = StyleSheet.create({
  panel: {
    position: 'absolute',
    start: 0,
    end: 0,
    bottom: 0,
    boxShadow: '0 -6px 18px rgba(30, 42, 59, 0.08)',
  },
  right: {
    backgroundColor: colours.correctBackground,
  },
  wrong: {
    backgroundColor: colours.incorrectBackground,
  },
  head: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  title: {
    fontSize: 20,
    lineHeight: 26,
    fontWeight: '600',
  },
  meaning: {
    alignSelf: 'stretch',
  },
});
