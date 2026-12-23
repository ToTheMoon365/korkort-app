// The sheets over an answered question in practice (D-175, SWR-APP-221) and
// in the review of an exam (D-184): the wording of a provision (S10) and the
// report of an error (S20). Each opens over the question and closes to the
// same question and answer, so that the learner keeps their place.
import type { Provision } from '@kortklar/content-schema';
import type { StoredQuestion } from '@kortklar/local-store';
import MessageCircleExclamationPoint from 'lucide-react-native/icons/message-circle-exclamation-point';
import Scale from 'lucide-react-native/icons/scale';
import { useState, type ComponentProps } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, TextInput, View } from 'react-native';

import { AppText } from '../design/AppText';
import { ContentText } from '../design/ContentText';
import { useFit } from '../design/fit';
import { Icon } from '../design/Icon';
import { Pressable } from '../design/Pressable';
import { Sheet } from '../design/Sheet';
import { colours, fontFamily, fontSizes } from '../design/tokens';
import type { PartColours } from '../home/parts';
import type { Language } from '../i18n/languages';
import { useLanguage } from '../i18n/LanguageProvider';
import {
  maxComment,
  reportCategories,
  sendReport,
  type ReportCategory,
} from '../report/errorReport';
import { useStore } from '../store/StoreProvider';

/** The symbol of a sheet on a tile in the part's colours. */
function SheetArt({
  icon,
  look,
}: {
  icon: ComponentProps<typeof Icon>['icon'];
  look: PartColours;
}) {
  const fit = useFit();
  return (
    <View
      style={[
        styles.art,
        { width: 56 * fit, height: 56 * fit, borderRadius: 15 * fit, backgroundColor: look.pill },
      ]}
    >
      <Icon icon={icon} colour={look.ink} size={26} />
    </View>
  );
}

/**
 * S10: the wording of the provisions that the question cites (SWR-APP-011),
 * from the release on the device, so it opens without a connection. With one
 * provision, its section is the title; with more, the title is Lagstöd and
 * each section heads its own wording, in the order the question cites them
 * (the PO, 2026-12-22). The statute stands under each section, and the
 * official Swedish wording, which the learner can select and copy, stands on
 * a line in the part's colour.
 */
export function ProvisionSheet({
  provisions,
  look,
  onClose,
}: {
  /** The provisions to show, or none while the sheet is closed. */
  provisions: readonly Provision[];
  look: PartColours;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const fit = useFit();
  // The sheet keeps its provisions while it goes out.
  const [shown, setShown] = useState(provisions);
  if (provisions.length > 0 && provisions !== shown) setShown(provisions);
  const several = shown.length > 1;
  const notes = [
    ...new Set(
      shown.map((provision) =>
        t('provision.retrieved', { date: provision.retrieved, source: hostOf(provision.source) }),
      ),
    ),
  ];
  return (
    <Sheet
      open={provisions.length > 0}
      onClose={onClose}
      title={several ? t('practice.legalBasis') : (shown[0]?.section ?? '')}
      art={<SheetArt icon={Scale} look={look} />}
      action={{ label: t('practice.backToQuestion'), onPress: onClose, testID: 'provision-back' }}
      testID="provision-sheet"
    >
      {language === 'sv' || shown.length === 0 ? null : (
        <AppText style={[styles.note, { marginTop: 8 * fit }]}>
          {t('provision.swedishOnly')}
        </AppText>
      )}
      {shown.map((provision, index) => (
        <View key={provision.id} style={{ marginTop: (index === 0 ? 2 : 18) * fit }}>
          {several ? (
            <ContentText language="sv" accessibilityRole="header" style={styles.section}>
              {provision.section}
            </ContentText>
          ) : null}
          <ContentText language="sv" style={styles.statute}>
            {`${provision.name} (${provision.number})`}
          </ContentText>
          <ContentText
            language="sv"
            selectable
            style={[
              styles.law,
              {
                marginTop: 12 * fit,
                paddingStart: 14 * fit,
                paddingVertical: 2 * fit,
                borderColor: look.line,
              },
            ]}
            testID="provision-wording"
          >
            {provision.wording}
          </ContentText>
        </View>
      ))}
      {notes.map((note) => (
        <AppText key={note} style={[styles.note, { marginTop: 12 * fit }]}>
          {note}
        </AppText>
      ))}
    </Sheet>
  );
}

/** The host of a web address, such as data.riksdagen.se. */
function hostOf(address: string): string {
  const match = /^https:\/\/([^/]+)/.exec(address);
  return match?.[1] ?? address;
}

/**
 * S20: the report of an error in the question (SWR-APP-053), one kind of
 * error from a fixed list and an optional comment of up to 500 characters,
 * which waits on the device until the next sync sends it (SWR-APP-054).
 */
export function ReportSheet({
  question,
  language,
  look,
  open,
  onClose,
  onSent,
}: {
  question: StoredQuestion;
  /** The content language shown, which the report names. */
  language: Language;
  look: PartColours;
  open: boolean;
  onClose: () => void;
  onSent: () => void;
}) {
  const { t } = useTranslation();
  const db = useStore();
  const fit = useFit();
  const [category, setCategory] = useState<ReportCategory>();
  const [comment, setComment] = useState('');
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={t('report.title')}
      art={<SheetArt icon={MessageCircleExclamationPoint} look={look} />}
      action={{
        label: t('report.send'),
        disabled: category === undefined,
        onPress: () => {
          if (category === undefined) return;
          sendReport(db, question, language, category, comment);
          setCategory(undefined);
          setComment('');
          onSent();
        },
        testID: 'send-report',
      }}
      quiet={{ label: t('practice.cancel'), onPress: onClose, testID: 'cancel-report' }}
      testID="report-sheet"
    >
      <AppText style={[styles.intro, { marginTop: 6 * fit }]}>{t('report.intro')}</AppText>
      <View
        accessibilityRole="radiogroup"
        accessibilityLabel={t('report.intro')}
        style={{ marginTop: 12 * fit, gap: 8 * fit }}
      >
        {reportCategories.map((option) => {
          const chosen = option === category;
          return (
            <Pressable
              key={option}
              accessibilityRole="radio"
              accessibilityState={{ checked: chosen }}
              onPress={() => {
                setCategory(option);
              }}
              style={[
                styles.choice,
                {
                  minHeight: 48 * fit,
                  gap: 12 * fit,
                  borderRadius: 14 * fit,
                  paddingHorizontal: (chosen ? 13.5 : 14) * fit,
                  borderWidth: chosen ? 2 : 1.5,
                },
                chosen && { borderColor: look.line, backgroundColor: look.tint },
              ]}
              testID={`category-${option}`}
            >
              <View
                style={[
                  styles.radio,
                  {
                    width: 22 * fit,
                    height: 22 * fit,
                    borderRadius: 11 * fit,
                    borderWidth: (chosen ? 6.5 : 2) * fit,
                  },
                  chosen && { borderColor: look.ink },
                ]}
              />
              <AppText style={styles.choiceText}>{t(`report.${option}`)}</AppText>
            </Pressable>
          );
        })}
      </View>
      <AppText style={[styles.intro, { marginTop: 14 * fit }]}>{t('report.comment')}</AppText>
      <TextInput
        accessibilityLabel={t('report.comment')}
        value={comment}
        onChangeText={setComment}
        maxLength={maxComment}
        multiline
        style={[
          styles.field,
          {
            marginTop: 8 * fit,
            minHeight: 84 * fit,
            borderRadius: 14 * fit,
            paddingHorizontal: 14 * fit,
            paddingVertical: 12 * fit,
            fontSize: fontSizes.body * fit,
          },
        ]}
        testID="report-comment"
      />
      <AppText style={[styles.count, { marginTop: 6 * fit }]} testID="report-characters">
        {t('report.characters', { used: comment.length, max: maxComment })}
      </AppText>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  art: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  section: {
    fontSize: 17,
    lineHeight: 24,
    fontWeight: '600',
  },
  statute: {
    color: colours.mutedText,
    fontSize: 14,
    lineHeight: 20,
  },
  law: {
    borderStartWidth: 3,
    fontSize: 17,
    lineHeight: 26,
    alignSelf: 'stretch',
  },
  note: {
    color: colours.mutedText,
    fontSize: 14,
    lineHeight: 20,
  },
  intro: {
    fontWeight: '600',
  },
  choice: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colours.surface,
    borderColor: '#e3ddd3',
  },
  radio: {
    borderColor: '#b9b2a6',
    backgroundColor: colours.surface,
  },
  choiceText: {
    flex: 1,
  },
  field: {
    borderWidth: 1.5,
    borderColor: '#c9c2b6',
    color: colours.text,
    fontFamily,
    textAlignVertical: 'top',
  },
  count: {
    color: colours.mutedText,
    fontSize: 13,
    lineHeight: 18,
    textAlign: 'right',
  },
});
