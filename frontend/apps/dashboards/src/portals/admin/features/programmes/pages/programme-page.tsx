import { formatCairoMoment, pickText } from '@tourpass/shared';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useLoaderData, useRevalidator } from 'react-router';

import { useLanguage } from '@/platform/i18n/use-language';

import type { Conflict, ProgrammeData } from '../api';
import { ConflictNotice } from '../components/conflict-notice';
import { ProgrammeForm } from '../components/programme-form';
import { PROGRAMMES_PATH } from '../paths';
import styles from './programme-page.module.css';

/**
 * The programme editor (`UC-S02`).
 *
 * **A version conflict is a screen, and this is where that decision lives.** The form hands one
 * up rather than printing it, because what to do about it is a decision about the whole window:
 * somebody has an afternoon's typing in front of them and the honest answer is to say what
 * happened, say how far behind they are, and let them reload **on purpose**. A form that said
 * "conflict, try again" would send them to retype it, and one that reloaded by itself would throw
 * it away without asking.
 *
 * Nothing is overwritten while the notice is up: the save was refused by the server and the form
 * is still exactly as they left it, so they can copy out of it before they reload.
 */
export function ProgrammePage() {
  const { t } = useTranslation();
  const language = useLanguage();
  const { programme, types } = useLoaderData<ProgrammeData>();
  const { revalidate } = useRevalidator();
  const [conflict, setConflict] = useState<Conflict | null>(null);

  return (
    <div className={styles.page}>
      <div className={styles.heading}>
        <div>
          <h1 className={styles.title}>{pickText(programme.title, language)}</h1>
          <p className={styles.meta}>
            {t(`programmes.status.${programme.status}`)} ·{' '}
            {t(programme.liveOnSite ? 'programmes.live' : 'programmes.notLive')} ·{' '}
            {t('programmes.savedAt', {
              at: formatCairoMoment(programme.updatedAt, language),
            })}
          </p>
        </div>
        <Link to={PROGRAMMES_PATH}>{t('programmes.backToList')}</Link>
      </div>

      {conflict === null ? null : (
        <ConflictNotice
          conflict={conflict}
          onReload={() => {
            setConflict(null);
            void revalidate();
          }}
        />
      )}

      <ProgrammeForm
        // Re-mounted when the loader brings a newer programme, so the fields and the hidden
        // version are the ones that were just read rather than the ones the form started with.
        key={programme.version}
        programme={programme}
        types={types}
        onSaved={() => void revalidate()}
        onConflict={(sentVersion, currentVersion) => setConflict({ sentVersion, currentVersion })}
      />
    </div>
  );
}
