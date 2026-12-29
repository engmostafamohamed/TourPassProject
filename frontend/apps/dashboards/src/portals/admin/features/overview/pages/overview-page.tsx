import { formatNumber } from '@tourpass/shared';
import { useTranslation } from 'react-i18next';

import { useSession } from '@/platform/auth/use-session';
import { useLanguage } from '@/platform/i18n/use-language';
import { ALL_SECTIONS, menuFor } from '@/portals/admin/core/layout';
import type { StaffSession } from '@/portals/admin/features/auth';

/**
 * The first page behind the guard, and the only one today.
 *
 * It proves the flow and nothing more: somebody is signed in, this is who, and these are the
 * sections their role reaches. The real overview — the revenue and booking tiles, the alerts, the
 * day's departures — is `TP-73` (`UC-S21`), and building it now would mean reading numbers out of
 * endpoints nobody has written.
 *
 * **The count is here on purpose.** `UC-S01`'s third criterion is that the menu shows only what
 * the role may open, and a line saying "4 of 16" is the shortest way for whoever is testing a new
 * role to see that it took.
 */
export function OverviewPage() {
  const { t } = useTranslation();
  const language = useLanguage();
  const session = useSession<StaffSession>();
  const open = menuFor(session.levels).length;

  return (
    <>
      <h1>{t('overview.title', { name: session.name })}</h1>
      <p>{t('overview.intro')}</p>
      {/* Both numbers through `formatNumber`: an Arabic page that says "4 of 16" in Latin digits
          beside Arabic-Indic dates is the defect `TP-103` found in an email and `TP-52` on a
          page. */}
      <p>
        {t('overview.openSections', {
          open: formatNumber(open, language),
          total: formatNumber(ALL_SECTIONS.length, language),
        })}
      </p>
    </>
  );
}
