import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';

import { HOME_PATH } from '@/platform/routing/return-to';

/** Any address inside the dashboard that is not a page. */
export function NotFoundPage() {
  const { t } = useTranslation();

  return (
    <main>
      <h1>{t('notFound.title')}</h1>
      <Link to={HOME_PATH}>{t('notFound.backHome')}</Link>
    </main>
  );
}
