import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';

import { HOME_PATH } from '@/platform/routing/return-to';

/**
 * Any address inside the back office that is not a page.
 *
 * It renders **inside** the shell, because it is only ever reached by somebody signed in — the
 * catch-all is a child of the guard (see `router.tsx`), so an anonymous visitor is sent to the
 * sign-in form and never learns whether a path exists here.
 */
export function AdminNotFoundPage() {
  const { t } = useTranslation();

  return (
    <>
      <h1>{t('notFound.title')}</h1>
      <Link to={HOME_PATH}>{t('admin.backToOverview')}</Link>
    </>
  );
}
