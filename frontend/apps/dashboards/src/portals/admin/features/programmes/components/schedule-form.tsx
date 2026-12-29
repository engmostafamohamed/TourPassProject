import { translationKeyFor } from '@tourpass/api-client';
import { formatNumber } from '@tourpass/shared';
import { Button, ErrorMessage, Field } from '@tourpass/ui';
import { useState } from 'react';
import { useFieldArray, useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';

import { zodResolver } from '@/platform/forms/zod-resolver';
import { useLanguage } from '@/platform/i18n/use-language';

import {
  type AdminProgramme,
  type AdminDepartures,
  conflictIn,
  type ScheduleEdits,
  scheduleEditsSchema,
  saveSchedule,
} from '../api';
import styles from './schedule-form.module.css';

/** Sunday first, as `weekdays` numbers them and as the prototype's own chips are ordered. */
const WEEKDAYS = [0, 1, 2, 3, 4, 5, 6] as const;

/**
 * When a programme departs (`UC-S04`, criterion 1).
 *
 * **It is checked against the programme's version, not one of its own.** `schedules` has no
 * version column and needs none: this is the editor's fifth tab, and `D66` already made every tab
 * share one read and one number. A second version on one screen would mean a conflict a planner
 * could resolve on one tab while another stayed stale.
 *
 * **Nothing is hidden on the strength of the mode.** `weekly` is the only mode that reads the
 * weekdays and `request` generates no dates at all, but a form that disabled the rest would be
 * deciding something the server decides, and a planner moving between modes would find their
 * weekdays cleared. They are kept, so switching back restores the choice.
 *
 * The save answers **how many dates it created**, which is the one thing a planner cannot see for
 * themselves: generation runs straight away rather than waiting for the nightly job, because an
 * empty list and a failed save look exactly alike (`TP-97`).
 */
export function ScheduleForm({
  programme,
  dates,
  onSaved,
  onConflict,
}: {
  programme: AdminProgramme;
  dates: AdminDepartures;
  onSaved: (version: number) => void;
  onConflict: (sent: number, current: number) => void;
}) {
  const { t } = useTranslation();
  const language = useLanguage();
  const [failure, setFailure] = useState<unknown>(null);
  const [created, setCreated] = useState<number | null>(null);

  const {
    control,
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ScheduleEdits>({
    resolver: zodResolver(scheduleEditsSchema),
    mode: 'onBlur',
    defaultValues: { schedule: dates.schedule },
  });

  const blackouts = useFieldArray({ control, name: 'schedule.blackouts' });

  async function submit(values: ScheduleEdits) {
    setFailure(null);
    setCreated(null);

    try {
      const saved = await saveSchedule(programme.id, programme.version, values);

      setCreated(saved.departuresCreated);
      onSaved(saved.version);
    } catch (error) {
      const conflict = conflictIn(error);

      if (conflict) {
        onConflict(conflict.sentVersion, conflict.currentVersion);

        return;
      }

      setFailure(error);
    }
  }

  return (
    <form className={styles.form} onSubmit={(event) => void handleSubmit(submit)(event)} noValidate>
      <ErrorMessage>
        {failure === null ? null : t(translationKeyFor(failure), { defaultValue: t('errors.UNKNOWN') })}
      </ErrorMessage>

      {created === null ? null : (
        <p className={styles.saved}>
          {t('programmes.dates.savedSchedule', { count: formatNumber(created, language) })}
        </p>
      )}

      <fieldset className={styles.group}>
        <legend className={styles.legend}>{t('programmes.dates.whenItRuns')}</legend>

        <div className={styles.field}>
          <label className={styles.label} htmlFor="schedule-mode">
            {t('programmes.dates.mode')}
          </label>
          <select id="schedule-mode" className={styles.select} {...register('schedule.mode')}>
            {(['dates', 'weekly', 'daily', 'request'] as const).map((mode) => (
              <option key={mode} value={mode}>
                {t(`programmes.dates.modes.${mode}`)}
              </option>
            ))}
          </select>
          <p className={styles.hint}>{t('programmes.dates.modeHint')}</p>
        </div>

        <fieldset className={styles.weekdays}>
          <legend className={styles.label}>{t('programmes.dates.weekdays')}</legend>
          {WEEKDAYS.map((weekday) => (
            <label key={weekday} className={styles.weekday} htmlFor={`schedule-weekday-${String(weekday)}`}>
              <input
                id={`schedule-weekday-${String(weekday)}`}
                type="checkbox"
                value={weekday}
                {...register('schedule.weekdays', { valueAsNumber: false })}
              />
              {t(`programmes.dates.weekdayNames.${String(weekday)}`)}
            </label>
          ))}
          <p className={styles.hint}>{t('programmes.dates.weekdaysHint')}</p>
        </fieldset>
      </fieldset>

      <fieldset className={styles.group}>
        <legend className={styles.legend}>{t('programmes.dates.seatsAndLimits')}</legend>

        <Field
          id="schedule-seats"
          label={t('programmes.dates.seatsPerDeparture')}
          type="number"
          min={1}
          hint={t('programmes.dates.seatsPerDepartureHint')}
          error={
            errors.schedule?.seatsPerDeparture === undefined ? undefined : t('programmes.dates.seatsInvalid')
          }
          {...register('schedule.seatsPerDeparture', { valueAsNumber: true })}
        />
        <Field
          id="schedule-cutoff"
          label={t('programmes.dates.cutoffHours')}
          type="number"
          min={0}
          hint={t('programmes.dates.cutoffHoursHint')}
          {...register('schedule.cutoffHours', { valueAsNumber: true })}
        />
        <Field
          id="schedule-horizon"
          label={t('programmes.dates.horizonDays')}
          type="number"
          min={1}
          hint={t('programmes.dates.horizonDaysHint')}
          {...register('schedule.horizonDays', { valueAsNumber: true })}
        />
        <Field
          id="schedule-min-pax"
          label={t('programmes.dates.minPax')}
          type="number"
          min={1}
          {...register('schedule.minPax', { valueAsNumber: true })}
        />
        <Field
          id="schedule-max-pax"
          label={t('programmes.dates.maxPax')}
          type="number"
          min={1}
          hint={t('programmes.dates.maxPaxHint')}
          {...register('schedule.maxPax', { valueAsNumber: true })}
        />
      </fieldset>

      <fieldset className={styles.group}>
        <legend className={styles.legend}>{t('programmes.dates.season')}</legend>

        <Field
          id="schedule-runs-from"
          label={t('programmes.dates.runsFrom')}
          type="date"
          hint={t('programmes.dates.seasonHint')}
          {...register('schedule.runsFrom')}
        />
        <Field
          id="schedule-runs-until"
          label={t('programmes.dates.runsUntil')}
          type="date"
          {...register('schedule.runsUntil')}
        />

        <label className={styles.checkbox} htmlFor="schedule-paused">
          <input id="schedule-paused" type="checkbox" {...register('schedule.paused')} />
          {t('programmes.dates.paused')}
        </label>
        <p className={styles.hint}>{t('programmes.dates.pausedHint')}</p>
      </fieldset>

      <fieldset className={styles.group}>
        <legend className={styles.legend}>{t('programmes.dates.blackouts')}</legend>
        <p className={styles.note}>{t('programmes.dates.blackoutsNote')}</p>

        {blackouts.fields.map((field, index) => (
          <div key={field.id} className={styles.row}>
            <Field
              id={`schedule-blackout-${String(index)}-from`}
              label={t('programmes.dates.blackoutFrom')}
              type="date"
              {...register(`schedule.blackouts.${index}.fromDate` as const)}
            />
            <Field
              id={`schedule-blackout-${String(index)}-to`}
              label={t('programmes.dates.blackoutTo')}
              type="date"
              {...register(`schedule.blackouts.${index}.toDate` as const)}
            />
            <Field
              id={`schedule-blackout-${String(index)}-reason`}
              label={t('programmes.dates.blackoutReason')}
              {...register(`schedule.blackouts.${index}.reason` as const)}
            />
            <Button type="button" variant="quiet" onClick={() => blackouts.remove(index)}>
              {t('programmes.dates.removeBlackout')}
            </Button>
          </div>
        ))}

        <Button
          type="button"
          variant="quiet"
          onClick={() => blackouts.append({ fromDate: '', toDate: '', reason: null })}
        >
          {t('programmes.dates.addBlackout')}
        </Button>
      </fieldset>

      <Button type="submit" disabled={isSubmitting}>
        {t('programmes.dates.saveSchedule')}
      </Button>
    </form>
  );
}
