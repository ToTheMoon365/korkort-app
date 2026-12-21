import type { LocalizedText } from '@kortklar/content-schema';
import { freeMoments } from '@kortklar/core';
import {
  lessonOf,
  publishedMoments,
  type InstalledRelease,
  type StoredLesson,
  type StoredMoment,
} from '@kortklar/local-store';
import { useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet } from 'react-native';

import { AccessNotice } from '../access/AccessGate';
import { momentLock, type LockedFunction } from '../access/locks';
import { useAccess } from '../access/useAccess';
import { BackButton } from '../design/BackButton';
import { MessageScreen } from '../design/MessageScreen';
import { Screen } from '../design/Screen';
import { spacing } from '../design/tokens';
import { useStore } from '../store/StoreProvider';

/** A moment that the learner may open, with its lesson and its chapter. */
export interface OpenMoment {
  moment: StoredMoment;
  lesson: StoredLesson;
  /** The chapter of the moment: its number, from 1, and its name. */
  chapter: { number: number; name: LocalizedText } | undefined;
}

interface MomentGateProps {
  release: InstalledRelease;
  momentId: string;
  /** The lesson or the check, which the sign-in opens after the sign-in (SWR-APP-152). */
  target: LockedFunction;
  children: (open: OpenMoment) => ReactNode;
}

/**
 * Opens the lesson or the check of a moment only when the learner may: with
 * access to the package, or when the moment is one of the free moments
 * (SWR-APP-183). Otherwise it says why, with the way to sign in or to the
 * passes, as the gate of practice does, also when a lock leads here through
 * the sign-in of an account without access.
 */
export function MomentGate({ release, momentId, target, children }: MomentGateProps) {
  const { t } = useTranslation();
  const db = useStore();
  const access = useAccess();
  const [moments] = useState(() => publishedMoments(db, release.package));
  const [lesson] = useState(() => lessonOf(db, release.package, momentId));
  const moment = moments.find((candidate) => candidate.id === momentId);
  if (moment === undefined || lesson === undefined) {
    return <MessageScreen message={t('book.missing')} />;
  }
  if (momentLock(access, freeMoments(moments).has(momentId)) !== 'open') {
    return (
      <Screen>
        <BackButton label={t('common.back')} />
        <ScrollView contentContainerStyle={styles.content}>
          <AccessNotice access={access} target={target} />
        </ScrollView>
      </Screen>
    );
  }
  const { testAreas } = release.definition;
  const index = testAreas.findIndex((area) => area.id === moment.testArea);
  const area = testAreas[index];
  return children({
    moment,
    lesson,
    chapter: area === undefined ? undefined : { number: index + 1, name: area.name },
  });
}

const styles = StyleSheet.create({
  content: {
    paddingVertical: spacing.l,
  },
});
