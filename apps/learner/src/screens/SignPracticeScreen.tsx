import { signChoiceCount, signPractice, type SignPracticeItem } from '@kortklar/core';
import { publishedRoadSigns, type StoredRoadSign } from '@kortklar/local-store';
import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet, View } from 'react-native';

import { AccessGate } from '../access/AccessGate';
import { useOffer } from '../access/useAccess';
import { ContentImage } from '../content/ContentImage';
import { AppText } from '../design/AppText';
import { BackButton } from '../design/BackButton';
import { Button } from '../design/Button';
import { ContentText } from '../design/ContentText';
import { MessageScreen } from '../design/MessageScreen';
import { Pressable } from '../design/Pressable';
import { Screen } from '../design/Screen';
import { colours, minTouchSize, radius, spacing } from '../design/tokens';
import { textIn } from '../i18n/contentText';
import type { Language } from '../i18n/languages';
import { useLanguage } from '../i18n/LanguageProvider';
import { useStudyPackage } from '../practice/useStudyPackage';
import { offeredSigns } from '../signs/offeredSigns';
import { useStore } from '../store/StoreProvider';
import { newActivityId, useStudyActivity } from '../studyTime/StudyClockProvider';

type Mode = 'sign-to-name' | 'name-to-sign';

/**
 * Road sign practice (SWR-APP-044, SWR-APP-045): every sign of the package
 * once, in random order, each with four choices. In `sign-to-name`, the
 * learner sees the sign and chooses its name; in `name-to-sign`, the learner
 * sees the name and chooses the sign. After a wrong choice, the screen shows
 * the correct sign with its name and meaning (SWR-APP-046). In the free
 * version it has the signs of the first category (SWR-APP-267).
 */
export function SignPracticeScreen() {
  const params = useLocalSearchParams<{ mode?: string }>();
  const mode: Mode = params.mode === 'name-to-sign' ? 'name-to-sign' : 'sign-to-name';
  return (
    <AccessGate what="signs" freeTier target={{ pathname: '/signs/practice', params: { mode } }}>
      <SignPractice mode={mode} />
    </AccessGate>
  );
}

function SignPractice({ mode }: { mode: Mode }) {
  const { t } = useTranslation();
  const db = useStore();
  const release = useStudyPackage();
  const offer = useOffer();
  const signs =
    release === undefined
      ? []
      : offeredSigns(
          publishedRoadSigns(db, release.package),
          release.definition.roadSignCategories,
          offer,
        );

  if (signs.length < signChoiceCount) {
    return <MessageScreen message={t('signs.tooFew')} />;
  }
  return <Session mode={mode} signs={signs} />;
}

function Session({ mode, signs }: { mode: Mode; signs: StoredRoadSign[] }) {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const [items, setItems] = useState<SignPracticeItem[]>(() => signPractice(signs, Math.random));
  const [activityId] = useState(newActivityId);
  const packageId = signs[0]?.package;
  useStudyActivity(
    packageId === undefined ? undefined : { package: packageId, activity: 'signs', id: activityId },
  );
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState<string>();
  const [answered, setAnswered] = useState<string>();
  const [correct, setCorrect] = useState(0);
  const byId = new Map(signs.map((sign) => [sign.id, sign]));
  const item = items[index];

  if (item === undefined) {
    return (
      <Screen>
        <BackButton label={t('common.back')} />
        <ScrollView contentContainerStyle={styles.content}>
          <AppText variant="title" accessibilityRole="header">
            {t('signs.done', { correct, total: items.length })}
          </AppText>
          <Button
            label={t('signs.again')}
            onPress={() => {
              setItems(signPractice(signs, Math.random));
              setIndex(0);
              setCorrect(0);
            }}
          />
        </ScrollView>
      </Screen>
    );
  }

  const sign = byId.get(item.signId);
  if (sign === undefined)
    throw new Error(`Road sign practice names the unknown sign ${item.signId}.`);
  const name = textIn(sign.name, language);
  const revealed = answered !== undefined;

  return (
    <Screen>
      <BackButton label={t('practice.end')} />
      <ScrollView contentContainerStyle={styles.content}>
        <AppText variant="muted" testID="sign-progress">
          {t('signs.progress', { number: index + 1, total: items.length })}
        </AppText>
        {mode === 'sign-to-name' ? (
          <>
            <AppText accessibilityRole="header" style={styles.prompt}>
              {t('signs.whichName')}
            </AppText>
            <ContentImage
              packageId={sign.package}
              file={sign.image}
              alt={{ text: t('signs.theSign'), language }}
              style={styles.shownSign}
              testID="shown-sign"
            />
          </>
        ) : (
          <>
            <AppText style={styles.prompt}>{t('signs.whichSign')}</AppText>
            <ContentText
              language={name.language}
              accessibilityRole="header"
              style={styles.shownName}
            >
              {name.text}
            </ContentText>
          </>
        )}
        <View accessibilityRole="radiogroup" style={styles.choices}>
          {item.choiceIds.map((choiceId, choiceIndex) => {
            const choice = byId.get(choiceId);
            if (choice === undefined) return null;
            return (
              <Choice
                key={choiceId}
                mode={mode}
                sign={choice}
                number={choiceIndex + 1}
                language={language}
                state={stateOf(choiceId, item.signId, selected, answered)}
                onSelect={() => {
                  setSelected(choiceId);
                }}
              />
            );
          })}
        </View>
        {revealed && (
          <AppText style={styles.result} testID="sign-result">
            {answered === item.signId ? t('practice.correct') : t('practice.incorrect')}
          </AppText>
        )}
        {revealed && answered !== item.signId && <CorrectSign sign={sign} language={language} />}
        {revealed ? (
          <Button
            label={t('signs.next')}
            onPress={() => {
              setIndex(index + 1);
              setSelected(undefined);
              setAnswered(undefined);
            }}
          />
        ) : (
          <Button
            label={t('practice.answer')}
            disabled={selected === undefined}
            onPress={() => {
              setAnswered(selected);
              if (selected === item.signId) setCorrect(correct + 1);
            }}
          />
        )}
      </ScrollView>
    </Screen>
  );
}

type ChoiceState = 'open' | 'selected' | 'correct' | 'incorrect' | 'closed';

function stateOf(
  choiceId: string,
  signId: string,
  selected: string | undefined,
  answered: string | undefined,
): ChoiceState {
  if (answered === undefined) return choiceId === selected ? 'selected' : 'open';
  if (choiceId === signId) return 'correct';
  return choiceId === answered ? 'incorrect' : 'closed';
}

interface ChoiceProps {
  mode: Mode;
  sign: StoredRoadSign;
  /** The choice's place, from 1, which names an image choice for screen readers. */
  number: number;
  language: Language;
  state: ChoiceState;
  onSelect: () => void;
}

/**
 * One of the four choices: a name, or a sign. A sign is labelled by its place
 * only, so that a screen reader does not give the answer away.
 */
function Choice({ mode, sign, number, language, state, onSelect }: ChoiceProps) {
  const { t } = useTranslation();
  const name = textIn(sign.name, language);
  const mark =
    state === 'correct'
      ? t('practice.correctOption')
      : state === 'incorrect'
        ? t('practice.yourAnswer')
        : undefined;
  const label = mode === 'sign-to-name' ? name.text : t('signs.choice', { number });
  const revealed = state === 'correct' || state === 'incorrect' || state === 'closed';
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityLabel={[label, mark].filter((part) => part !== undefined).join(', ')}
      accessibilityState={{ checked: state === 'selected', disabled: revealed }}
      disabled={revealed}
      onPress={onSelect}
      style={[styles.choice, choiceStyles[state]]}
      testID={`choice-${sign.id}`}
    >
      {mode === 'sign-to-name' ? (
        <ContentText language={name.language}>{name.text}</ContentText>
      ) : (
        <ContentImage
          packageId={sign.package}
          file={sign.image}
          alt={{ text: label, language }}
          style={styles.choiceImage}
        />
      )}
      {mark !== undefined && <AppText style={styles.mark}>{mark}</AppText>}
    </Pressable>
  );
}

/** The correct sign with its name and meaning, after a wrong choice (SWR-APP-046). */
function CorrectSign({ sign, language }: { sign: StoredRoadSign; language: Language }) {
  const { t } = useTranslation();
  const name = textIn(sign.name, language);
  const meaning = textIn(sign.meaning, language);
  return (
    <View style={styles.correctSign} testID="correct-sign">
      <AppText accessibilityRole="header" style={styles.result}>
        {t('signs.correctSign')}
      </AppText>
      <ContentImage
        packageId={sign.package}
        file={sign.image}
        alt={name}
        style={styles.choiceImage}
      />
      <ContentText language={name.language} style={styles.result}>
        {`${sign.code} ${name.text}`}
      </ContentText>
      <ContentText language={meaning.language}>{meaning.text}</ContentText>
    </View>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: spacing.m,
    paddingBottom: spacing.xl,
  },
  prompt: {
    fontWeight: '600',
  },
  shownSign: {
    width: 160,
    alignSelf: 'center',
  },
  shownName: {
    fontSize: 20,
    fontWeight: '600',
  },
  choices: {
    gap: spacing.s,
  },
  choice: {
    gap: spacing.xs,
    minHeight: minTouchSize,
    padding: spacing.m,
    borderRadius: radius,
    borderWidth: 2,
  },
  choiceImage: {
    width: 96,
  },
  mark: {
    fontWeight: '600',
  },
  result: {
    fontWeight: '600',
  },
  correctSign: {
    gap: spacing.s,
    padding: spacing.m,
    borderRadius: radius,
    backgroundColor: colours.correctBackground,
  },
});

const choiceStyles = StyleSheet.create({
  open: { borderColor: colours.border },
  selected: { borderColor: colours.accent, backgroundColor: colours.selected },
  correct: { borderColor: colours.correct, backgroundColor: colours.correctBackground },
  incorrect: { borderColor: colours.incorrect, backgroundColor: colours.incorrectBackground },
  closed: { borderColor: colours.divider },
});
