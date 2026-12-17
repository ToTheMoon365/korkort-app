import { useRouter } from 'expo-router';
import Lock from 'lucide-react-native/icons/lock';
import { useTranslation } from 'react-i18next';

import { Button } from '../design/Button';

import { signInFor, type LockedFunction } from './locks';
import { useAccess } from './useAccess';

interface LockedButtonProps {
  /** The name of the function, such as Vägmärken. */
  label: string;
  /** The function, which the sign-in shows after the sign-in (SWR-APP-152). */
  target: LockedFunction;
  testID?: string;
}

/**
 * A function that the learner sees but cannot use yet (SWR-APP-096). Screen
 * readers hear that it is locked and why. Without an account it opens the
 * sign-in, which then shows the function (SWR-APP-152). With an account that
 * has no access, it opens access and purchase (S28).
 */
export function LockedButton({ label, target, testID }: LockedButtonProps) {
  const { t } = useTranslation();
  const router = useRouter();
  const signedOut = useAccess() === 'signed out';
  return (
    <Button
      variant="secondary"
      icon={Lock}
      label={label}
      accessibilityLabel={t(signedOut ? 'access.lockedSignedOut' : 'access.lockedNone', {
        name: label,
      })}
      onPress={() => {
        router.push(signedOut ? signInFor(target) : '/purchase');
      }}
      testID={testID}
    />
  );
}
