import { useTranslation } from 'react-i18next';

import { developmentPackageNames } from './releases';

/** The name of a package in the interface language, such as körkort B, or its ID when it has none. */
export function usePackageName(): (packageId: string) => string {
  const { t } = useTranslation();
  return (packageId) => {
    if (packageId === 'se-b') return t('packageNames.carB');
    const development = developmentPackageNames()[packageId];
    return development === undefined ? packageId : t(development);
  };
}
