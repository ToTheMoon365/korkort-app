import type { InstalledRelease } from '@teoriproffs/local-store';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import ChevronRight from 'lucide-react-native/icons/chevron-right';
import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet, View } from 'react-native';

import { BookBar, PartTag } from '../book/BookBar';
import { coachPartNames, coachPartOf } from '../coach/coachPart';
import {
  choicesOf,
  inChoice,
  matches,
  readConversations,
  sameChoice,
  type Choice,
  type Conversation,
} from '../coach/conversations';
import { DayLine } from '../coach/DayLine';
import { dateOf } from '../dates';
import { AppText } from '../design/AppText';
import { Choices } from '../design/Choices';
import { ContentText } from '../design/ContentText';
import { useFit } from '../design/fit';
import { Icon } from '../design/Icon';
import { fullLines } from '../design/lineBreaks';
import { MessageScreen } from '../design/MessageScreen';
import { Pressable } from '../design/Pressable';
import { SearchField } from '../design/SearchField';
import { colours, fontSizes, pageMargin, partSizes, spacing } from '../design/tokens';
import { partColours, type PartColours } from '../home/parts';
import { textIn } from '../i18n/contentText';
import type { Language } from '../i18n/languages';
import { useLanguage } from '../i18n/LanguageProvider';
import { CoachDrawing } from '../practice/PracticeDrawings';
import { useStudyPackage } from '../practice/useStudyPackage';
import { useStore } from '../store/StoreProvider';

const cardShadow = '0 1px 2px rgba(30, 42, 59, 0.05), 0 8px 22px rgba(30, 42, 59, 0.07)';

/** The key of a choice in the row of choices. */
function keyOf(choice: Choice): string {
  return choice.kind === 'test-area' ? `area-${choice.id}` : choice.kind;
}

/**
 * AI-coachen (UXS S45, D-180): the learner's conversations with the coach
 * about the questions of the package, which stay on the phone (PD-031). A
 * search and a row of choices narrow them (SWR-APP-236, SWR-APP-237), and
 * they show the newest first under the day of their latest exchange
 * (SWR-APP-235). A conversation opens the coach for its question with all
 * its questions and answers, without spending a question of the day.
 * Övning, the start of an exam and the road sign library open the page
 * (SWR-APP-239), whose tag and colours it takes from the route:
 * `/coach/conversations?part=…`, where the part is practice, exam or signs.
 * From the road sign library, the page opens on the conversations about
 * road signs.
 */
export function CoachConversationsScreen() {
  const { t } = useTranslation();
  const release = useStudyPackage();
  if (release === undefined) return <MessageScreen message={t('start.noContent')} />;
  return <CoachConversations release={release} />;
}

function CoachConversations({ release }: { release: InstalledRelease }) {
  const { t } = useTranslation();
  const { language, direction } = useLanguage();
  const router = useRouter();
  const db = useStore();
  const fit = useFit();
  const params = useLocalSearchParams<{ part?: string }>();
  const part = coachPartOf(params.part);
  const look = partColours[part];
  const opening: Choice = part === 'signs' ? { kind: 'road-signs' } : { kind: 'all' };

  // The coach adds to the conversations, so they are read again each time the
  // page comes into view. useFocusEffect needs a stable callback.
  const [conversations, setConversations] = useState(() => readConversations(db, release.package));
  useFocusEffect(
    useCallback(() => {
      setConversations(readConversations(db, release.package));
    }, [db, release.package]),
  );
  const [search, setSearch] = useState('');
  const [choice, setChoice] = useState<Choice>(opening);
  const [scrolled, setScrolled] = useState(false);

  const testAreas = release.definition.testAreas;
  const choices = choicesOf(conversations, testAreas, part === 'signs' ? opening : undefined);
  // A choice whose conversations are gone gives way to all of them.
  const chosen = choices.find((one) => sameChoice(one, choice)) ?? choices[0] ?? opening;
  const inTheChoice = conversations.filter((one) => inChoice(one, chosen));
  const shown = inTheChoice.filter((one) => matches(one, search, language));

  function labelOf(one: Choice): string {
    if (one.kind === 'all') return t('coach.conversations.all');
    if (one.kind === 'road-signs') return t('coach.conversations.roadSigns');
    const area = testAreas.find((candidate) => candidate.id === one.id);
    return area === undefined ? one.id : textIn(area.name, language).text;
  }

  function open(conversation: Conversation) {
    router.push({
      pathname: '/coach',
      params: { package: release.package, question: conversation.question.id, language, part },
    });
  }

  return (
    <View style={[styles.screen, { direction }]} testID="coach-conversations">
      <BookBar
        kind="back"
        scrolled={scrolled}
        onPress={() => {
          if (router.canGoBack()) router.back();
          else router.replace('/');
        }}
      >
        <PartTag
          label={t(coachPartNames[part])}
          pill={look.pill}
          ink={look.ink}
          testID="coach-conversations-part"
        />
      </BookBar>
      <ScrollView
        contentContainerStyle={{
          paddingHorizontal: pageMargin * fit,
          paddingTop: 14 * fit,
          paddingBottom: spacing.l * fit,
        }}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        onScroll={(event) => {
          setScrolled(event.nativeEvent.contentOffset.y > 0);
        }}
        scrollEventThrottle={32}
      >
        <AppText accessibilityRole="header" style={styles.title}>
          {t('coach.conversations.title')}
        </AppText>
        <AppText style={[styles.subtitle, { marginTop: spacing.xs * fit }]}>
          {t('coach.conversations.subtitle')}
        </AppText>
        {conversations.length > 0 && (
          <>
            <View style={{ marginTop: 18 * fit }}>
              <SearchField
                value={search}
                onChange={setSearch}
                placeholder={t('coach.conversations.search')}
                clearLabel={t('coach.conversations.clear')}
                testID="conversations-search"
              />
            </View>
            <View style={{ marginTop: 12 * fit }}>
              <Choices
                options={choices.map((one) => ({ key: keyOf(one), label: labelOf(one) }))}
                chosen={keyOf(chosen)}
                onChoose={(key) => {
                  const next = choices.find((one) => keyOf(one) === key);
                  if (next !== undefined) setChoice(next);
                }}
                look={look}
                testID="conversations-choice"
              />
            </View>
          </>
        )}
        {shown.length > 0 ? (
          shown.map((conversation, index) => {
            const day = dateOf(new Date(conversation.lastAsked));
            const before = shown[index - 1];
            const firstOfDay = before === undefined || dateOf(new Date(before.lastAsked)) !== day;
            return (
              <View key={conversation.question.id}>
                {firstOfDay && <DayLine day={day} first={index === 0} />}
                <ConversationCard
                  conversation={conversation}
                  language={language}
                  look={look}
                  onPress={() => {
                    open(conversation);
                  }}
                />
              </View>
            );
          })
        ) : inTheChoice.length > 0 ? (
          <AppText
            accessibilityLiveRegion="polite"
            style={[styles.noMatch, { marginTop: 26 * fit }]}
            testID="conversations-no-match"
          >
            {t('coach.conversations.noMatch', { search: search.trim() })}
          </AppText>
        ) : (
          <View style={[styles.empty, { marginTop: 26 * fit, gap: 12 * fit }]}>
            <CoachDrawing size={56 * fit} colours={look} />
            <View style={styles.emptyText}>
              <AppText style={styles.emptyTitle} testID="conversations-empty">
                {t(
                  chosen.kind === 'road-signs'
                    ? 'coach.conversations.noneRoadSigns'
                    : 'coach.conversations.none',
                )}
              </AppText>
              <AppText style={[styles.subtitle, { marginTop: 2 * fit }]}>
                {t('coach.conversations.noneText')}
              </AppText>
            </View>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

interface ConversationCardProps {
  conversation: Conversation;
  language: Language;
  look: PartColours;
  onPress: () => void;
}

/** A conversation: its whole practice question, and the learner's latest question after "Du:" in up to two lines. */
function ConversationCard({ conversation, language, look, onPress }: ConversationCardProps) {
  const { t } = useTranslation();
  const fit = useFit();
  const shown = textIn(conversation.question.text, language);
  const you = t('coach.conversations.you', {
    question: conversation.exchanges.at(-1)?.question ?? '',
  });
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${shown.text}, ${you}`}
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        {
          marginTop: 10 * fit,
          borderRadius: 20 * fit,
          minHeight: 72 * fit,
          paddingVertical: 14 * fit,
          paddingStart: 16 * fit,
          paddingEnd: 12 * fit,
          gap: 10 * fit,
        },
        pressed && styles.pressed,
      ]}
      testID="coach-conversation"
    >
      <View style={styles.cardText}>
        <ContentText language={shown.language} {...fullLines} style={styles.question}>
          {shown.text}
        </ContentText>
        <AppText style={[styles.you, { marginTop: 4 * fit }]} numberOfLines={2}>
          {you}
        </AppText>
      </View>
      <Icon icon={ChevronRight} directional colour={look.ink} size={20} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colours.background,
  },
  title: {
    fontSize: partSizes.page,
    fontWeight: '600',
  },
  subtitle: {
    color: colours.mutedText,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colours.surface,
    boxShadow: cardShadow,
  },
  pressed: {
    backgroundColor: colours.pressed,
  },
  cardText: {
    flex: 1,
  },
  question: {
    fontSize: fontSizes.body,
    lineHeight: 22,
    fontWeight: '600',
  },
  you: {
    color: colours.mutedText,
    fontSize: 14,
    lineHeight: 20,
  },
  noMatch: {
    color: colours.mutedText,
  },
  empty: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  emptyText: {
    flex: 1,
  },
  emptyTitle: {
    fontSize: 17,
    lineHeight: 22,
    fontWeight: '600',
  },
});
