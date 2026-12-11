import type { AnswerOption, QuestionMedia } from '@kortklar/content-schema';
import type { StoredQuestion } from '@kortklar/local-store';
import Circle from 'lucide-react-native/icons/circle';
import CircleCheck from 'lucide-react-native/icons/circle-check';
import CircleDot from 'lucide-react-native/icons/circle-dot';
import CircleX from 'lucide-react-native/icons/circle-x';
import ImageIcon from 'lucide-react-native/icons/image';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '../design/AppText';
import { ContentText } from '../design/ContentText';
import { Icon } from '../design/Icon';
import { colours, fontSizes, minTouchSize, radius, spacing } from '../design/tokens';
import { textIn } from '../i18n/contentText';
import type { Language } from '../i18n/languages';

interface QuestionCardProps {
  question: StoredQuestion;
  /** The content language. */
  language: Language;
  /** The option that the learner has selected and not yet answered with. */
  selected: string | undefined;
  /** The option that the learner answered with, once they have answered. */
  answered: string | undefined;
  /**
   * Whether the card marks the correct option and the learner's answer. It
   * does once the learner has answered, and in the review of an exam also for
   * a question that the learner left without an answer.
   */
  revealed?: boolean;
  onSelect: (optionId: string) => void;
}

/**
 * The question screen's content (SWR-APP-003): the question text, its image
 * when it has one, and all its answer options, of which the learner selects
 * exactly one. Once the learner has answered, the card marks the chosen
 * option as correct or incorrect and highlights the correct option
 * (SWR-APP-005). Each mark has an icon and a text as well as a colour. In an
 * exam, the card never marks an answer, and the learner may change it until
 * the exam is submitted (SWR-APP-015, SWR-APP-019).
 */
export function QuestionCard({
  question,
  language,
  selected,
  answered,
  revealed = answered !== undefined,
  onSelect,
}: QuestionCardProps) {
  const text = textIn(question.text, language);
  return (
    <View style={styles.card} testID={`question-${question.id}`}>
      <ContentText language={text.language} accessibilityRole="header" style={styles.question}>
        {text.text}
      </ContentText>
      {question.media !== undefined && (
        <MediaPlaceholder media={question.media} language={language} />
      )}
      <View accessibilityRole="radiogroup" accessibilityLabel={text.text} style={styles.options}>
        {question.options.map((option) => (
          <Option
            key={option.id}
            option={option}
            language={language}
            selected={option.id === selected}
            answered={answered}
            revealed={revealed}
            onSelect={onSelect}
          />
        ))}
      </View>
    </View>
  );
}

type OptionState = 'open' | 'selected' | 'correct' | 'incorrect' | 'closed';

function stateOf(
  option: AnswerOption,
  selected: boolean,
  answered: string | undefined,
  revealed: boolean,
): OptionState {
  if (!revealed) return selected ? 'selected' : 'open';
  if (option.correct) return 'correct';
  return option.id === answered ? 'incorrect' : 'closed';
}

const icons = {
  open: { icon: Circle, colour: colours.mutedText },
  selected: { icon: CircleDot, colour: colours.accent },
  correct: { icon: CircleCheck, colour: colours.correct },
  incorrect: { icon: CircleX, colour: colours.incorrect },
  closed: { icon: Circle, colour: colours.mutedText },
} as const;

interface OptionProps {
  option: AnswerOption;
  language: Language;
  selected: boolean;
  answered: string | undefined;
  revealed: boolean;
  onSelect: (optionId: string) => void;
}

function Option({ option, language, selected, answered, revealed, onSelect }: OptionProps) {
  const { t } = useTranslation();
  const state = stateOf(option, selected, answered, revealed);
  const text = option.text === undefined ? undefined : textIn(option.text, language);
  const image = option.image === undefined ? undefined : textIn(option.image.alt, language);
  const mark =
    state === 'correct'
      ? t('practice.correctOption')
      : state === 'incorrect'
        ? t('practice.yourAnswer')
        : undefined;
  const label = [image?.text, text?.text, mark].filter((part) => part !== undefined).join(', ');
  const { icon, colour } = icons[state];

  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityLabel={label}
      accessibilityState={{
        checked: revealed ? option.id === answered : selected,
        disabled: revealed,
      }}
      disabled={revealed}
      onPress={() => {
        onSelect(option.id);
      }}
      testID={`option-${option.id}`}
      style={({ pressed }) => [
        styles.option,
        optionStyles[state],
        pressed && state === 'open' && styles.pressed,
      ]}
    >
      <Icon icon={icon} colour={colour} testID={`option-${option.id}-${state}`} />
      <View style={styles.optionContent}>
        {image !== undefined && (
          <View style={styles.optionImage}>
            <Icon icon={ImageIcon} colour={colours.mutedText} />
            <ContentText language={image.language} style={styles.optionImageText}>
              {image.text}
            </ContentText>
          </View>
        )}
        {text !== undefined && (
          <ContentText language={text.language} style={styles.optionText}>
            {text.text}
          </ContentText>
        )}
        {mark !== undefined && (
          <AppText
            variant="muted"
            style={[
              styles.mark,
              { color: state === 'correct' ? colours.correct : colours.incorrect },
            ]}
          >
            {mark}
          </AppText>
        )}
      </View>
    </Pressable>
  );
}

/**
 * Stands in for the image or video of a question until the app shows media
 * (WP-007, part 2). It shows the text alternative, which every image that is
 * needed to answer has in every content language (SWR-CMS-015).
 */
function MediaPlaceholder({ media, language }: { media: QuestionMedia; language: Language }) {
  const { t } = useTranslation();
  const alt = media.alt === undefined ? undefined : textIn(media.alt, language);
  return (
    <View style={styles.media} testID="question-media">
      <View style={styles.mediaTitle}>
        <Icon icon={ImageIcon} colour={colours.mutedText} />
        <AppText style={styles.mediaLabel}>
          {media.type === 'image' ? t('practice.image') : t('practice.video')}
        </AppText>
      </View>
      {alt !== undefined && <ContentText language={alt.language}>{alt.text}</ContentText>}
      <AppText variant="muted">{t('practice.mediaLater')}</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: spacing.m,
  },
  question: {
    fontSize: fontSizes.question,
    fontWeight: '600',
    lineHeight: 26,
    alignSelf: 'stretch',
  },
  options: {
    gap: spacing.s,
  },
  option: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.m,
    minHeight: minTouchSize,
    padding: spacing.m,
    borderRadius: radius,
    borderWidth: 2,
  },
  pressed: {
    backgroundColor: colours.pressed,
  },
  optionContent: {
    flex: 1,
    gap: spacing.xs,
  },
  optionText: {
    alignSelf: 'stretch',
  },
  optionImage: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.s,
  },
  optionImageText: {
    flex: 1,
  },
  mark: {
    fontWeight: '700',
  },
  media: {
    gap: spacing.s,
    padding: spacing.m,
    borderRadius: radius,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: colours.mutedText,
    backgroundColor: colours.pressed,
  },
  mediaTitle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.s,
  },
  mediaLabel: {
    fontWeight: '700',
  },
});

const optionStyles = StyleSheet.create({
  open: {
    borderColor: colours.divider,
    backgroundColor: colours.background,
  },
  selected: {
    borderColor: colours.accent,
    backgroundColor: colours.selected,
  },
  correct: {
    borderColor: colours.correct,
    backgroundColor: colours.correctBackground,
  },
  incorrect: {
    borderColor: colours.incorrect,
    backgroundColor: colours.incorrectBackground,
  },
  closed: {
    borderColor: colours.divider,
    backgroundColor: colours.background,
  },
});
