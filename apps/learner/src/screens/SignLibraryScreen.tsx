import { signChoiceCount } from '@kortklar/core';
import { publishedRoadSigns, type Database, type StoredRoadSign } from '@kortklar/local-store';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FlatList, StyleSheet, View } from 'react-native';

import { AccessGate } from '../access/AccessGate';
import { useExplainLock } from '../access/LockProvider';
import { UnlockRow } from '../access/UnlockRow';
import { useOffer } from '../access/useAccess';
import { CoachConversationsLink } from '../coach/CoachConversationsLink';
import { readConversations } from '../coach/conversations';
import { ContentImage } from '../content/ContentImage';
import { AppText } from '../design/AppText';
import { BackButton } from '../design/BackButton';
import { Button } from '../design/Button';
import { ContentText } from '../design/ContentText';
import { Fit } from '../design/fit';
import { Screen } from '../design/Screen';
import { colours, spacing } from '../design/tokens';
import { partColours } from '../home/parts';
import { textIn } from '../i18n/contentText';
import type { Language } from '../i18n/languages';
import { useLanguage } from '../i18n/LanguageProvider';
import { useStudyPackage } from '../practice/useStudyPackage';
import { offeredSigns } from '../signs/offeredSigns';
import { useStore } from '../store/StoreProvider';

/**
 * The road sign library (SWR-APP-043): the road signs of the package,
 * grouped by sign category in the package's order, each with its image, code,
 * name and meaning in the content language. From here the learner starts the
 * two kinds of road sign practice (SWR-APP-044, SWR-APP-045). The free
 * version has the signs of the first category, with the way to the others
 * (SWR-APP-267).
 */
export function SignLibraryScreen() {
  return (
    <AccessGate what="signs" freeTier target={{ pathname: '/signs' }}>
      <Fit>
        <SignLibrary />
      </Fit>
    </AccessGate>
  );
}

/** The conversations about road signs of the package, or none without a package. */
function countRoadSignConversations(db: Database, packageId: string | undefined): number {
  if (packageId === undefined) return 0;
  return readConversations(db, packageId).filter((one) => one.aboutRoadSigns).length;
}

function SignLibrary() {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const router = useRouter();
  const db = useStore();
  const release = useStudyPackage();
  const offer = useOffer();
  const explainLock = useExplainLock();
  const all = release === undefined ? [] : publishedRoadSigns(db, release.package);
  const categories = release?.definition.roadSignCategories ?? [];
  const signs = offeredSigns(all, categories, offer);
  const free = categories.find((category) => category.id === signs[0]?.category)?.name;
  const canPractise = signs.length >= signChoiceCount;
  const groups = categories
    .map((category) => ({ category, signs: signs.filter((sign) => sign.category === category.id) }))
    .filter((group) => group.signs.length > 0);
  // The library leads to the conversations about road signs when there are any (SWR-APP-239).
  const [roadSignConversations, setRoadSignConversations] = useState(() =>
    countRoadSignConversations(db, release?.package),
  );
  useFocusEffect(
    useCallback(() => {
      setRoadSignConversations(countRoadSignConversations(db, release?.package));
    }, [db, release?.package]),
  );

  function practise(mode: 'sign-to-name' | 'name-to-sign') {
    router.push({ pathname: '/signs/practice', params: { mode } });
  }

  return (
    <Screen>
      <BackButton label={t('common.back')} />
      {/* Car B has over 300 signs, so the groups below the first ones are drawn as the learner scrolls. */}
      <FlatList
        data={groups}
        keyExtractor={(group) => group.category.id}
        initialNumToRender={3}
        maxToRenderPerBatch={1}
        contentContainerStyle={styles.content}
        ListHeaderComponent={
          <View style={styles.head}>
            <AppText variant="title" accessibilityRole="header">
              {t('signs.title')}
            </AppText>
            {signs.length === 0 ? (
              <AppText>{t('signs.none')}</AppText>
            ) : (
              <>
                <Button
                  label={t('signs.signToName')}
                  disabled={!canPractise}
                  onPress={() => {
                    practise('sign-to-name');
                  }}
                />
                <Button
                  variant="secondary"
                  label={t('signs.nameToSign')}
                  disabled={!canPractise}
                  onPress={() => {
                    practise('name-to-sign');
                  }}
                />
                {!canPractise && <AppText variant="muted">{t('signs.tooFew')}</AppText>}
                {signs.length < all.length && free !== undefined && (
                  <UnlockRow
                    title={t('signs.unlockAll', { number: all.length })}
                    line={t('signs.freeGroup', { group: textIn(free, language).text })}
                    look={partColours.signs}
                    onPress={() => {
                      explainLock({ what: 'signs', target: { pathname: '/signs' } });
                    }}
                    testID="signs-unlock"
                  />
                )}
                {roadSignConversations > 0 && (
                  <CoachConversationsLink count={roadSignConversations} />
                )}
              </>
            )}
          </View>
        }
        renderItem={({ item: group }) => {
          const name = textIn(group.category.name, language);
          return (
            <View style={styles.category} testID={`category-${group.category.id}`}>
              <ContentText
                language={name.language}
                accessibilityRole="header"
                style={styles.categoryName}
              >
                {name.text}
              </ContentText>
              {group.signs.map((sign) => (
                <SignRow key={sign.id} sign={sign} language={language} />
              ))}
            </View>
          );
        }}
      />
    </Screen>
  );
}

/** One sign of the library: its image, its code and name, and its meaning. */
function SignRow({ sign, language }: { sign: StoredRoadSign; language: Language }) {
  const name = textIn(sign.name, language);
  const meaning = textIn(sign.meaning, language);
  return (
    <View style={styles.sign} testID={`sign-${sign.id}`}>
      <ContentImage packageId={sign.package} file={sign.image} alt={name} style={styles.image} />
      <View style={styles.signText}>
        <ContentText language={name.language} style={styles.signName}>
          {`${sign.code} ${name.text}`}
        </ContentText>
        <ContentText language={meaning.language}>{meaning.text}</ContentText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: spacing.m,
    paddingBottom: spacing.xl,
  },
  head: {
    gap: spacing.m,
  },
  category: {
    gap: spacing.s,
    paddingTop: spacing.s,
    borderTopWidth: 1,
    borderTopColor: colours.divider,
  },
  categoryName: {
    fontWeight: '600',
  },
  sign: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.m,
  },
  image: {
    width: 64,
  },
  signText: {
    flex: 1,
    gap: spacing.xs,
  },
  signName: {
    fontWeight: '600',
  },
});
