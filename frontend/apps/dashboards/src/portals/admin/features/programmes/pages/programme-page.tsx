import { formatCairoMoment, pickText } from '@tourpass/shared';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useLoaderData, useRevalidator } from 'react-router';

import { useLanguage } from '@/platform/i18n/use-language';

import type { Conflict, ProgrammeData } from '../api';
import { ConflictNotice } from '../components/conflict-notice';
import { EditorTabs } from '../components/editor-tabs';
import { ItineraryForm } from '../components/itinerary-form';
import { PhotosForm } from '../components/photos-form';
import { PoliciesForm } from '../components/policies-form';
import { ProgrammeForm } from '../components/programme-form';
import type { EditorTab } from '../components/tabs';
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
 *
 * **The four tabs share one read and one version** (`TP-56`). The row has a single `version`, so a
 * save on any tab makes the other three stale — which is why every save answers the new number and
 * `revalidate()` brings the whole programme back. The forms are **unmounted** as the tab changes,
 * on purpose: a hidden form holding edits nobody can see is a way to lose work quietly, and the
 * tab bar is buttons rather than links so that moving between them never leaves the page.
 */
export function ProgrammePage() {
  const { t } = useTranslation();
  const language = useLanguage();
  const { programme, types } = useLoaderData<ProgrammeData>();
  const { revalidate } = useRevalidator();
  const [conflict, setConflict] = useState<Conflict | null>(null);
  const [tab, setTab] = useState<EditorTab>('basics');

  const onSaved = () => {
    void revalidate();
  };
  const onConflict = (sentVersion: number, currentVersion: number) => {
    setConflict({ sentVersion, currentVersion });
  };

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

      <EditorTabs
        current={tab}
        onChange={(next) => {
          setConflict(null);
          setTab(next);
        }}
      />

      <div id={`programme-panel-${tab}`} role="tabpanel" aria-labelledby={`programme-tab-${tab}`}>
        {/* Keyed on the version so that the loader bringing a newer programme re-mounts the form:
            the fields, and the version each save sends, are then the ones just read. */}
        {tab === 'basics' ? (
          <ProgrammeForm
            key={programme.version}
            programme={programme}
            types={types}
            onSaved={onSaved}
            onConflict={onConflict}
          />
        ) : null}
        {tab === 'itinerary' ? (
          <ItineraryForm
            key={programme.version}
            programme={programme}
            onSaved={onSaved}
            onConflict={onConflict}
          />
        ) : null}
        {tab === 'photos' ? (
          <PhotosForm
            key={programme.version}
            programme={programme}
            onSaved={onSaved}
            onConflict={onConflict}
          />
        ) : null}
        {tab === 'policies' ? (
          <PoliciesForm
            key={programme.version}
            programme={programme}
            onSaved={onSaved}
            onConflict={onConflict}
          />
        ) : null}
      </div>
    </div>
  );
}
