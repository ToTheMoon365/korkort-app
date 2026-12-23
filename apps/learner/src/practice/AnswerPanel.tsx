// The panel that rises from the foot over an answered question, in practice
// (S08, D-175) and in the review of an exam (S15, D-184), in the colour of
// right or wrong, with the feedback and the two sheets that open from it: the
// wording of the law (S10) and the report of an error (S20).
import type { Provision } from '@kortklar/content-schema';
import type { StoredAnswer, StoredQuestion } from '@kortklar/local-store';
import { useState } from 'react';
import { ScrollView, StyleSheet, useWindowDimensions } from 'react-native';

import { useFit } from '../design/fit';
import { RisingFeedback } from '../design/RisingFeedback';
import { colours, pageMargin, spacing } from '../design/tokens';
import type { PartColours } from '../home/parts';
import type { Language } from '../i18n/languages';

import { ProvisionSheet, ReportSheet } from './AnswerSheets';
import { provisionOf, rulesFirst } from './legalBasis';
import { PracticeFeedback } from './PracticeFeedback';

interface AnswerPanelProps {
  question: StoredQuestion;
  /** The learner's answer, or undefined for a question of an exam that they left without one. */
  answer: StoredAnswer | undefined;
  /** The content language in which the question shows. */
  language: Language;
  /** The wording of the provisions in the release on the device. */
  provisions: readonly Provision[];
  look: PartColours;
  /** The part that the coach opens from. */
  part: 'practice' | 'exam';
  /** The height of the foot, which stands on the panel's ground. */
  footerHeight: number;
  /** Tells the screen how high the panel is, with the foot, so that the question can scroll above it. */
  onHeight: (height: number) => void;
}

/**
 * Give the panel a key of its own for each answer when it shall rise anew, as
 * in practice. In a review, where nothing is answered, it stands in place from
 * the start, and its content follows the question.
 */
export function AnswerPanel({
  question,
  answer,
  language,
  provisions,
  look,
  part,
  footerHeight,
  onHeight,
}: AnswerPanelProps) {
  const fit = useFit();
  const window = useWindowDimensions();
  const [lawOpen, setLawOpen] = useState(false);
  const [reporting, setReporting] = useState(false);
  /** The questions in which the learner has reported an error from here. */
  const [reported, setReported] = useState<readonly string[]>([]);
  return (
    <>
      <RisingFeedback
        onHeight={onHeight}
        still={part === 'exam'}
        style={[
          styles.panel,
          answer?.correct === true ? styles.right : styles.wrong,
          {
            paddingBottom: footerHeight,
            borderTopStartRadius: spacing.l * fit,
            borderTopEndRadius: spacing.l * fit,
          },
        ]}
        testID="practice-feedback"
      >
        {/* With a large text size, the feedback scrolls in at most half the screen. */}
        <ScrollView
          key={question.id}
          style={{ maxHeight: window.height / 2 }}
          contentContainerStyle={{
            paddingTop: spacing.l * fit - spacing.xs * fit,
            paddingHorizontal: pageMargin * fit,
          }}
        >
          <PracticeFeedback
            question={question}
            answer={answer}
            language={language}
            provisions={provisions}
            look={look}
            part={part}
            onOpenLaw={() => {
              setLawOpen(true);
            }}
            onReport={() => {
              setReporting(true);
            }}
            reported={reported.includes(question.id)}
          />
        </ScrollView>
      </RisingFeedback>
      <ProvisionSheet
        provisions={lawOpen ? provisionsOf(question, provisions) : []}
        look={look}
        onClose={() => {
          setLawOpen(false);
        }}
      />
      <ReportSheet
        key={question.id}
        question={question}
        language={language}
        look={look}
        open={reporting}
        onClose={() => {
          setReporting(false);
        }}
        onSent={() => {
          setReporting(false);
          setReported([...reported, question.id]);
        }}
      />
    </>
  );
}

/** The provisions that a question cites, each once, the rules first and any course plan last. */
function provisionsOf(question: StoredQuestion, provisions: readonly Provision[]): Provision[] {
  const cited = rulesFirst(question.sources)
    .map((source) => provisionOf(provisions, source))
    .filter((provision) => provision !== undefined);
  return cited.filter((provision, index) => cited.indexOf(provision) === index);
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
});
