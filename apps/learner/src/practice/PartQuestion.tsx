// A question of a practice session in its part's colours (practice.css in
// docs/06-ux/mockups/src/home, D-175): its picture on a card with a button
// that opens it in full screen, then the question, as in the real test
// (D-181), and its answer options, of which the learner selects exactly one
// (SWR-APP-003). The selected option
// takes the part's colour; after the answer, the right option shows in green
// with Rätt svar and a wrong answer in red with Ditt svar, each with a symbol
// (SWR-APP-005).
import type { AnswerOption, QuestionMedia } from '@teoriproffs/content-schema';
import type { StoredQuestion } from '@teoriproffs/local-store';
import Maximize2 from 'lucide-react-native/icons/maximize-2';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { ContentImage } from '../content/ContentImage';
import { RightMark, WrongMark } from '../design/AnswerMarks';
import { AppText } from '../design/AppText';
import { ContentText } from '../design/ContentText';
import { useFit } from '../design/fit';
import { Icon } from '../design/Icon';
import { fullLines } from '../design/lineBreaks';
import { Pressable } from '../design/Pressable';
import { colours, fontSizes, minTouchSize } from '../design/tokens';
import type { PartColours } from '../home/parts';
import { textIn } from '../i18n/contentText';
import type { Language } from '../i18n/languages';

import { PicturePlaceholder } from './PicturePlaceholder';

export type OptionState = 'open' | 'chosen' | 'right' | 'wrong' | 'closed';

interface PartQuestionProps {
  question: StoredQuestion;
  language: Language;
  look: PartColours;
  selected: string | undefined;
  /** The option that the learner answered with, once they have answered. */
  answered: string | undefined;
  /** Whether the right option shows although the question has no answer, as in the review of an exam (S15). */
  revealed?: boolean;
  onSelect: (optionId: string) => void;
  onOpenImage: () => void;
}

export function PartQuestion({
  question,
  language,
  look,
  selected,
  answered,
  revealed = false,
  onSelect,
  onOpenImage,
}: PartQuestionProps) {
  const fit = useFit();
  const text = textIn(question.text, language);
  return (
    <View testID={`question-${question.id}`}>
      {question.media?.type === 'image' ? (
        <Picture
          packageId={question.package}
          media={question.media}
          language={language}
          look={look}
          onOpen={onOpenImage}
        />
      ) : (
        <PicturePlaceholder testArea={question.testArea} look={look} />
      )}
      <ContentText
        language={text.language}
        accessibilityRole="header"
        {...fullLines}
        style={[styles.question, { marginTop: 18 * fit }]}
      >
        {text.text}
      </ContentText>
      <View
        accessibilityRole="radiogroup"
        accessibilityLabel={text.text}
        style={{ marginTop: 24 * fit, gap: 12 * fit }}
      >
        {question.options.map((option) => (
          <AnswerCard
            key={option.id}
            packageId={question.package}
            option={option}
            language={language}
            look={look}
            state={
              revealed || answered !== undefined
                ? closedState(option, answered)
                : option.id === selected
                  ? 'chosen'
                  : 'open'
            }
            onSelect={onSelect}
          />
        ))}
      </View>
    </View>
  );
}

/** How an option stands once the answer shows: the right one, the learner's wrong one, or closed. */
function closedState(option: AnswerOption, answered: string | undefined): OptionState {
  if (option.correct) return 'right';
  return option.id === answered ? 'wrong' : 'closed';
}

type ImageMedia = Extract<QuestionMedia, { type: 'image' }>;

/** The question's picture on a card in the part's tint, with the button that opens it in full screen (SWR-APP-004). */
function Picture({
  packageId,
  media,
  language,
  look,
  onOpen,
}: {
  packageId: string;
  media: ImageMedia;
  language: Language;
  look: PartColours;
  onOpen: () => void;
}) {
  const { t } = useTranslation();
  const fit = useFit();
  const alt = media.alt === undefined ? undefined : textIn(media.alt, language);
  return (
    <Pressable
      accessibilityRole="imagebutton"
      accessibilityLabel={alt?.text ?? t('practice.image')}
      accessibilityHint={t('practice.openImage')}
      onPress={onOpen}
      style={[
        styles.picture,
        {
          marginTop: 8 * fit,
          height: 176 * fit,
          borderRadius: 20 * fit,
          padding: 8 * fit,
          backgroundColor: look.tint,
        },
      ]}
      testID="question-media"
    >
      <ContentImage
        packageId={packageId}
        file={media.file}
        alt={alt}
        style={styles.image}
        testID="question-image"
      />
      <View
        style={[
          styles.zoom,
          {
            end: 10 * fit,
            bottom: 10 * fit,
            width: 36 * fit,
            height: 36 * fit,
            borderRadius: 18 * fit,
          },
        ]}
      >
        <Icon icon={Maximize2} colour={colours.text} size={18} />
      </View>
    </Pressable>
  );
}

export function AnswerCard({
  packageId,
  option,
  language,
  look,
  state,
  onSelect,
}: {
  packageId: string;
  option: Pick<AnswerOption, 'id' | 'text' | 'image'>;
  language: Language;
  look: PartColours;
  state: OptionState;
  onSelect: (optionId: string) => void;
}) {
  const { t } = useTranslation();
  const fit = useFit();
  const text = option.text === undefined ? undefined : textIn(option.text, language);
  const image = option.image === undefined ? undefined : textIn(option.image.alt, language);
  const word =
    state === 'right'
      ? t('practice.correctOption')
      : state === 'wrong'
        ? t('practice.yourAnswer')
        : undefined;
  const marked = state === 'chosen' || state === 'right' || state === 'wrong';
  const answered = state === 'right' || state === 'wrong' || state === 'closed';
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityLabel={[image?.text, text?.text, word]
        .filter((part) => part !== undefined)
        .join(', ')}
      accessibilityState={{ checked: state === 'chosen' || state === 'wrong', disabled: answered }}
      disabled={answered}
      onPress={() => {
        onSelect(option.id);
      }}
      style={({ pressed }) => [
        styles.option,
        {
          minHeight: 60 * fit,
          gap: 12 * fit,
          borderRadius: 16 * fit,
          paddingVertical: 12 * fit,
          paddingHorizontal: (marked ? 13.5 : 14) * fit,
          borderWidth: marked ? 2 : 1.5,
        },
        state === 'chosen' && { borderColor: look.line, backgroundColor: look.tint },
        state === 'right' && styles.right,
        state === 'wrong' && styles.wrong,
        pressed && state === 'open' && styles.pressed,
      ]}
      testID={`option-${option.id}`}
    >
      {state === 'right' ? (
        <RightMark testID={`option-${option.id}-right`} />
      ) : state === 'wrong' ? (
        <WrongMark testID={`option-${option.id}-wrong`} />
      ) : (
        <View
          style={[
            styles.radio,
            {
              width: 22 * fit,
              height: 22 * fit,
              borderRadius: 11 * fit,
              borderWidth: (state === 'chosen' ? 6.5 : 2) * fit,
            },
            state === 'chosen' && { borderColor: look.ink },
          ]}
          testID={`option-${option.id}-${state}`}
        />
      )}
      <View style={[styles.content, { gap: 4 * fit }]}>
        {option.image === undefined ? null : (
          <ContentImage
            packageId={packageId}
            file={option.image.file}
            alt={image}
            style={styles.optionImage}
            testID={`option-${option.id}-image`}
          />
        )}
        {text === undefined ? null : (
          <ContentText language={text.language} style={styles.optionText}>
            {text.text}
          </ContentText>
        )}
      </View>
      {word === undefined ? null : (
        <AppText
          style={[styles.word, { color: state === 'right' ? colours.correct : colours.incorrect }]}
        >
          {word}
        </AppText>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  question: {
    fontSize: fontSizes.question,
    lineHeight: 29,
    fontWeight: '600',
    alignSelf: 'stretch',
  },
  picture: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    boxShadow: '0 1px 2px rgba(30, 42, 59, 0.06), 0 6px 16px rgba(30, 42, 59, 0.06)',
  },
  image: {
    height: '100%',
    maxWidth: '100%',
  },
  zoom: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colours.surface,
    boxShadow: '0 1px 2px rgba(30, 42, 59, 0.1), 0 3px 8px rgba(30, 42, 59, 0.1)',
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    minWidth: minTouchSize,
    backgroundColor: colours.surface,
    borderColor: '#e3ddd3',
    boxShadow: '0 1px 2px rgba(30, 42, 59, 0.04)',
  },
  right: {
    borderColor: colours.correct,
    backgroundColor: colours.correctBackground,
  },
  wrong: {
    borderColor: colours.incorrect,
    backgroundColor: colours.incorrectBackground,
  },
  pressed: {
    backgroundColor: colours.pressed,
  },
  radio: {
    borderColor: '#b9b2a6',
    backgroundColor: colours.surface,
  },
  content: {
    flex: 1,
    minWidth: 0,
  },
  optionText: {
    fontSize: fontSizes.body,
    lineHeight: 23,
    alignSelf: 'stretch',
  },
  optionImage: {
    width: '50%',
    maxWidth: 160,
  },
  word: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '600',
  },
});
