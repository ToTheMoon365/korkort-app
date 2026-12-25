import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Keyboard, useWindowDimensions, View } from 'react-native';

import { useFit } from '../design/fit';
import { Sheet } from '../design/Sheet';
import { TextField } from '../design/TextField';
import { pageMargin } from '../design/tokens';
import {
  initialOf,
  learnerAnswers,
  nameMaxLength,
  type LearnerAnswers,
} from '../newLearner/answers';
import { LearnerCard } from '../newLearner/LearnerCard';
import { useLearnerOnCard } from '../newLearner/learnerOnCard';
import { PictureChoices } from '../newLearner/PictureChoices';

/**
 * Ditt kort in the settings (S24): the name and the picture of the first
 * questions (S31), with the learner's card beside the title, which changes
 * with every letter and press. Each change holds at once (SWR-APP-317). The
 * name stands so high in the sheet that the keyboard never covers it.
 */
export function CardSheet({
  open,
  onClose,
  learner,
}: {
  open: boolean;
  onClose: () => void;
  learner: LearnerAnswers;
}) {
  const { t } = useTranslation();
  const { width } = useWindowDimensions();
  const fit = useFit();
  // The field keeps the name as the learner writes it, also with a space at its end. It starts from
  // the name of now each time, since a sync may have brought another one.
  const [name, setName] = useState(learner.name);
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) setName(learner.name);
  }
  const trimmed = name.trim();
  const card = useLearnerOnCard({ ...learner, name: trimmed });
  const close = () => {
    Keyboard.dismiss();
    onClose();
  };
  return (
    <Sheet
      open={open}
      onClose={close}
      still
      title={t('settings.card')}
      line={t('settings.cardHint')}
      beside={
        <View style={{ marginEnd: -4 * fit }}>
          <LearnerCard width={146 * fit} {...card} />
        </View>
      }
      action={{ label: t('settings.done'), onPress: close, testID: 'card-sheet-done' }}
      testID="card-sheet"
    >
      <View style={{ marginTop: 10 * fit }}>
        <TextField
          label={t('newLearner.nameLabel')}
          value={name}
          onChangeText={(value) => {
            setName(value);
            learnerAnswers.set({ name: value });
          }}
          placeholder={t('newLearner.nameHint')}
          maxLength={nameMaxLength}
          autoCapitalize="words"
          autoComplete="given-name"
          autoCorrect={false}
          textContentType="givenName"
          returnKeyType="done"
          testID="card-name"
        />
      </View>
      <PictureChoices
        on="sheet"
        width={width - 2 * pageMargin * fit}
        letter={initialOf(trimmed)}
        chosen={learner.picture}
        onChoose={(picture) => {
          learnerAnswers.set({ picture });
        }}
      />
    </Sheet>
  );
}
