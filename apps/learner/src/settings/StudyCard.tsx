import type { InstalledRelease } from '@teoriproffs/local-store';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useWindowDimensions } from 'react-native';

import { useOffer } from '../access/useAccess';
import { useFit } from '../design/fit';
import { Sheet } from '../design/Sheet';
import { pageMargin, spacing } from '../design/tokens';
import { Hairline, WhiteCard } from '../design/WhiteCard';
import { examsOf } from '../exam/exams';
import { useLanguage } from '../i18n/LanguageProvider';
import { learnerAnswers, levels, type LearnerAnswers } from '../newLearner/answers';
import { LicenceChoices } from '../newLearner/LicenceChoices';
import { TestDaySheet } from '../plan/TestDaySheet';
import { useStore } from '../store/StoreProvider';
import { useToday } from '../today';

import { ChoiceSheet } from './ChoiceSheet';
import { DayDrawing, LevelDrawing, LicenceDrawing, rowArt } from './RowDrawings';
import { SettingRow } from './SettingRow';
import { testLine } from './settingsWords';

/**
 * Ditt plugg in the settings (S24): the answers of the first questions that
 * Din plan goes by (SWR-APP-157), each with its sheet: the licence, the level
 * and the day of the test.
 */
export function StudyCard({
  learner,
  release,
}: {
  learner: LearnerAnswers;
  release: InstalledRelease | undefined;
}) {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const { width } = useWindowDimensions();
  const fit = useFit();
  const db = useStore();
  const today = useToday();
  const free = useOffer() === 'free tier';
  const [open, setOpen] = useState<'licence' | 'level' | 'test'>();
  // The free version has one exam. Once it is taken, the third level can only start with questions.
  const [examTaken, setExamTaken] = useState(false);
  const level = learner.level === '' ? 'begun' : learner.level;
  const close = () => {
    setOpen(undefined);
  };
  return (
    <>
      <WhiteCard title={t('settings.study')} testID="settings-study">
        <SettingRow
          art={<LicenceDrawing size={rowArt * fit} vehicle="car" />}
          name={t('settings.licence')}
          line={t('settings.licenceB')}
          onPress={() => {
            setOpen('licence');
          }}
          testID="settings-licence"
        />
        <Hairline />
        <SettingRow
          art={<LevelDrawing size={rowArt * fit} level={level} />}
          name={t('settings.level')}
          line={t(`newLearner.levels.${level}`)}
          onPress={() => {
            setExamTaken(
              free && release !== undefined && examsOf(db, release.package, true).length > 0,
            );
            setOpen('level');
          }}
          testID="settings-level"
        />
        <Hairline />
        <SettingRow
          art={<DayDrawing size={rowArt * fit} day={learner.test} />}
          name={t('newLearner.testLabel')}
          line={testLine(t, language, learner.test, today)}
          onPress={() => {
            setOpen('test');
          }}
          testID="settings-test-day"
        />
      </WhiteCard>
      <Sheet
        open={open === 'licence'}
        onClose={close}
        title={t('newLearner.licenceTitle')}
        line={t('settings.licenceLater')}
        action={{ label: t('settings.done'), onPress: close, testID: 'licence-sheet-done' }}
        testID="licence-sheet"
      >
        <LicenceChoices
          width={width - 2 * pageMargin * fit}
          top={spacing.m}
          onChoose={(licence) => {
            learnerAnswers.set({ licence });
          }}
        />
      </Sheet>
      <ChoiceSheet
        open={open === 'level'}
        onClose={close}
        title={t('newLearner.levelTitle')}
        line={t('settings.levelHint')}
        options={levels.map((value) => ({
          value,
          label: t(`newLearner.levels.${value}`),
          detail: t(`settings.levelDoes.${value === 'soon' && examTaken ? 'some' : value}`),
          testID: `level-${value}`,
        }))}
        chosen={level}
        onChoose={(chosen) => {
          learnerAnswers.set({ level: chosen });
        }}
        testID="level-sheet"
      />
      <TestDaySheet open={open === 'test'} onClose={close} />
    </>
  );
}
