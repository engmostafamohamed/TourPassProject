import { formatNumber } from '@tourpass/shared';
import { Button } from '@tourpass/ui';
import { useTranslation } from 'react-i18next';

import { useLanguage } from '@/platform/i18n/use-language';

import type { Conflict } from '../api';
import styles from './conflict-notice.module.css';

/**
 * Somebody else saved first (`UC-S02` criterion 2, as the person sees it).
 *
 * **It is a screen and not an error message**, and that is the whole decision. The person has an
 * afternoon's typing in front of them; the honest answer is to say what happened, say how far
 * behind they are, and let them reload **on purpose**. A sentence saying "conflict, try again"
 * sends them to retype it, and a page that reloaded by itself would throw it away without asking.
 *
 * Nothing has been overwritten while this is up — the server refused the save — so the form is
 * still exactly as they left it and they can copy out of it before they press the button.
 *
 * It is its own component so that the one thing nobody can reach by loading a page can still be
 * rendered and read in both languages.
 */
export function ConflictNotice({ conflict, onReload }: { conflict: Conflict; onReload: () => void }) {
  const { t } = useTranslation();
  const language = useLanguage();

  return (
    <div className={styles.notice} role="alert">
      <h2 className={styles.title}>{t('programmes.conflict.title')}</h2>

      {/* Through `formatNumber`, because i18next interpolates with `String(value)` and an Arabic
          sentence with Latin digits in it is two digit systems in one line — the defect `TP-52`
          found on a live page and `TP-103` found in a delivered email. */}
      <p className={styles.body}>
        {t('programmes.conflict.body', {
          sent: formatNumber(conflict.sentVersion, language),
          current: formatNumber(conflict.currentVersion, language),
        })}
      </p>

      <p className={styles.body}>{t('programmes.conflict.keep')}</p>

      <Button type="button" variant="quiet" onClick={onReload}>
        {t('programmes.conflict.reload')}
      </Button>
    </div>
  );
}
