import { translationKeyFor } from '@tourpass/api-client';
import { cairoInstant, cairoLocalValue, formatCairoMoment } from '@tourpass/shared';
import { Button, ErrorMessage, Field } from '@tourpass/ui';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { useLanguage } from '@/platform/i18n/use-language';

import { type AdminProgramme, type ChecklistGap, checklistIn, conflictIn, publishProgramme } from '../api';
import styles from './publish-panel.module.css';

/**
 * Putting a programme on the website (`UC-S06`, `TP-59`).
 *
 * **The checklist comes from the server's refusal, not from reading the form.** Whether a
 * programme is finished is a fact about rows this panel has not read — a photograph a colleague
 * deleted a minute ago, the Arabic somebody is still writing — and `CLAUDE.md`'s rule is that the
 * frontend decides no status. So pressing Publish is how the question gets asked, and a refusal
 * is **news rather than a failure**: it lists what is left and sends the person to the tab that
 * fixes each one. `UC-S07` is the read that puts the same list up *before* the button is pressed.
 *
 * **Now or at a time, as one choice.** Two buttons would make "schedule" look like a different
 * action; it is the same decision with a time on it, which is why the API takes one field.
 *
 * The picked time is **Cairo's**, read through `cairoInstant`: the control holds a wall clock with
 * no zone, and a planner in Cairo typing 09:00 means 09:00 there whatever their laptop thinks
 * (`D12`). A time already past is left to the server to refuse — it owns "now", and a browser
 * clock an hour out would otherwise refuse a time the server would have accepted.
 */
export function PublishPanel({
  programme,
  onSaved,
  onConflict,
}: {
  programme: AdminProgramme;
  onSaved: (version: number) => void;
  onConflict: (sent: number, current: number) => void;
}) {
  const { t } = useTranslation();
  const language = useLanguage();
  const [later, setLater] = useState(programme.status === 'scheduled');
  const [when, setWhen] = useState(programme.publishAt === null ? '' : cairoLocalValue(programme.publishAt));
  const [reason, setReason] = useState('');
  const [gaps, setGaps] = useState<ChecklistGap[] | null>(null);
  const [failure, setFailure] = useState<unknown>(null);
  const [busy, setBusy] = useState(false);

  // The API names the tab (`basics`, `days`, `price`) and the words are the admin's, which is the
  // split every screen here uses: the server names the thing and the client says it. A tab this
  // app has no word for falls back to the name itself, because a sentence with
  // `programmes.publish.tabs.route` in it is worse than one with `route`.
  const tabWord = (tab: string): string => t(`programmes.publish.tabs.${tab}`, { defaultValue: tab });

  async function publish() {
    setFailure(null);
    setGaps(null);
    setBusy(true);

    try {
      const published = await publishProgramme(
        programme.id,
        programme.version,
        later ? cairoInstant(when) : null,
        reason.trim() === '' ? null : reason.trim(),
      );

      onSaved(published.version);
    } catch (error) {
      const conflict = conflictIn(error);

      if (conflict) {
        onConflict(conflict.sentVersion, conflict.currentVersion);

        return;
      }

      const missing = checklistIn(error);

      if (missing) {
        setGaps(missing);

        return;
      }

      setFailure(error);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={styles.panel}>
      <ErrorMessage>
        {failure === null ? null : t(translationKeyFor(failure), { defaultValue: t('errors.UNKNOWN') })}
      </ErrorMessage>

      <section className={styles.state} aria-labelledby="publish-state">
        <h2 className={styles.heading} id="publish-state">
          {t('programmes.publish.stateTitle')}
        </h2>
        <p className={styles.now}>
          {t(`programmes.status.${programme.status}`)} ·{' '}
          {t(programme.liveOnSite ? 'programmes.live' : 'programmes.notLive')}
        </p>
        {programme.status === 'scheduled' && programme.publishAt !== null ? (
          <p className={styles.at}>
            {t('programmes.publish.goesLiveAt', { at: formatCairoMoment(programme.publishAt, language) })}
          </p>
        ) : null}
      </section>

      {gaps === null ? null : (
        // `role="alert"` rather than a quiet list: the person pressed a button and this is the
        // answer to it, so a screen reader has to be told without being asked.
        <section className={styles.gaps} role="alert" aria-labelledby="publish-gaps">
          <h2 className={styles.heading} id="publish-gaps">
            {t('programmes.publish.notReady')}
          </h2>
          <ul className={styles.list}>
            {gaps.map((gap) => (
              <li className={styles.gap} key={gap.key}>
                <span className={styles.what}>{gap.message}</span>{' '}
                <span className={styles.where}>
                  {t('programmes.publish.fixOn', { tab: tabWord(gap.tab) })}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <fieldset className={styles.fieldset}>
        <legend className={styles.legend}>{t('programmes.publish.whenTitle')}</legend>

        <label className={styles.choice} htmlFor="publish-now">
          <input
            checked={!later}
            id="publish-now"
            name="publish-when"
            onChange={() => setLater(false)}
            type="radio"
            value="now"
          />
          {t('programmes.publish.now')}
        </label>

        <label className={styles.choice} htmlFor="publish-later">
          <input
            checked={later}
            id="publish-later"
            name="publish-when"
            onChange={() => setLater(true)}
            type="radio"
            value="later"
          />
          {t('programmes.publish.later')}
        </label>

        {later ? (
          <Field
            dir="ltr"
            hint={t('programmes.publish.atHint')}
            id="publish-at"
            label={t('programmes.publish.at')}
            onChange={(event) => setWhen(event.target.value)}
            type="datetime-local"
            value={when}
          />
        ) : null}
      </fieldset>

      <Field
        hint={t('programmes.publish.reasonHint')}
        id="publish-reason"
        label={t('programmes.publish.reason')}
        maxLength={200}
        onChange={(event) => setReason(event.target.value)}
        value={reason}
      />

      <Button
        // A time has to be in the control before a scheduled publish can be asked for; the
        // *server* decides whether it is in the future, because it owns what "now" is.
        disabled={busy || (later && when.trim() === '')}
        onClick={() => void publish()}
        type="button"
      >
        {t(later ? 'programmes.publish.schedule' : 'programmes.publish.publishNow')}
      </Button>
    </div>
  );
}
