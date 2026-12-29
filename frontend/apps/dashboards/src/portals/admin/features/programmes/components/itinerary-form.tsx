import { translationKeyFor } from '@tourpass/api-client';
import { Button, ErrorMessage, Field } from '@tourpass/ui';
import { useState } from 'react';
import { useFieldArray, useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';

import { zodResolver } from '@/platform/forms/zod-resolver';

import {
  type AdminProgramme,
  conflictIn,
  type ItineraryEdits,
  itineraryEditsSchema,
  saveItinerary,
} from '../api';
import { linesToText, textToLines } from './bilingual-lines';
import styles from './itinerary-form.module.css';

/**
 * The day-by-day plan (`UC-S03`, criterion 1).
 *
 * **A day has no number, and that is the whole design.** Its position in the list is its day
 * number: the server renumbers from 1 on every save, so moving a card up *is* the reorder and
 * removing one *is* the delete. A form with a "day number" field would let two cards claim day 3
 * and leave somebody to work out which the trip actually runs.
 *
 * **An empty card is dropped rather than refused.** A planner who adds a row and changes their
 * mind should not have to find a delete button, and the server drops it too — so what the form
 * shows after a save is what the row holds. The one thing it will not take is a card with a
 * paragraph and no heading, which is the prototype's own rule (`peErrDayTitle`) and reads as an
 * error on the title.
 *
 * The place, the start time and the length sit apart from the text on purpose: they are facts
 * about the trip and are shared by both languages, which is how the prototype keeps them too
 * (`peDayDetails`) and what our columns already express.
 */
export function ItineraryForm({
  programme,
  onSaved,
  onConflict,
}: {
  programme: AdminProgramme;
  onSaved: (version: number) => void;
  onConflict: (sent: number, current: number) => void;
}) {
  const { t } = useTranslation();
  const [failure, setFailure] = useState<unknown>(null);
  const [saved, setSaved] = useState(false);

  const {
    control,
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ItineraryEdits>({
    resolver: zodResolver(itineraryEditsSchema),
    mode: 'onBlur',
    defaultValues: { days: programme.itinerary.map(({ dayNo: _dayNo, ...day }) => day) },
  });

  const { fields, append, remove, move } = useFieldArray({ control, name: 'days' });

  async function submit(values: ItineraryEdits) {
    setFailure(null);
    setSaved(false);

    try {
      const version = await saveItinerary(programme.id, programme.version, values);

      setSaved(true);
      onSaved(version);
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

      {saved ? <p className={styles.saved}>{t('programmes.form.saved')}</p> : null}

      {fields.length === 0 ? <p className={styles.empty}>{t('programmes.itinerary.empty')}</p> : null}

      {fields.map((field, index) => (
        <fieldset key={field.id} className={styles.day}>
          {/* The heading says which day this is, from its position — the same number the server
              will give it. Nothing here is editable, because the position is the number. */}
          <legend className={styles.legend}>{t('programmes.itinerary.day', { day: index + 1 })}</legend>

          <div className={styles.controls}>
            <Button
              type="button"
              variant="quiet"
              disabled={index === 0}
              onClick={() => move(index, index - 1)}
            >
              {t('programmes.itinerary.moveUp')}
            </Button>
            <Button
              type="button"
              variant="quiet"
              disabled={index === fields.length - 1}
              onClick={() => move(index, index + 1)}
            >
              {t('programmes.itinerary.moveDown')}
            </Button>
            <Button type="button" variant="quiet" onClick={() => remove(index)}>
              {t('programmes.itinerary.removeDay')}
            </Button>
          </div>

          <Field
            id={`day-${String(index)}-title-en`}
            label={t('programmes.itinerary.titleEn')}
            dir="ltr"
            error={
              errors.days?.[index]?.title?.en === undefined
                ? undefined
                : t('programmes.itinerary.titleEnInvalid')
            }
            {...register(`days.${index}.title.en` as const)}
          />
          <Field
            id={`day-${String(index)}-title-ar`}
            label={t('programmes.itinerary.titleAr')}
            dir="rtl"
            {...register(`days.${index}.title.ar` as const)}
          />

          <div>
            <label className={styles.label} htmlFor={`day-${String(index)}-body-en`}>
              {t('programmes.itinerary.bodyEn')}
            </label>
            <textarea
              className={styles.textarea}
              id={`day-${String(index)}-body-en`}
              dir="ltr"
              rows={3}
              {...register(`days.${index}.body.en` as const)}
            />
          </div>
          <div>
            <label className={styles.label} htmlFor={`day-${String(index)}-body-ar`}>
              {t('programmes.itinerary.bodyAr')}
            </label>
            <textarea
              className={styles.textarea}
              id={`day-${String(index)}-body-ar`}
              dir="rtl"
              rows={3}
              {...register(`days.${index}.body.ar` as const)}
            />
          </div>

          <div>
            <label className={styles.label} htmlFor={`day-${String(index)}-acts-en`}>
              {t('programmes.itinerary.thingsToDoEn')}
            </label>
            <textarea
              className={styles.textarea}
              id={`day-${String(index)}-acts-en`}
              dir="ltr"
              rows={3}
              defaultValue={linesToText(programme.itinerary[index]?.thingsToDo.en ?? [])}
              {...register(`days.${index}.thingsToDo.en` as const, { setValueAs: textToLines })}
            />
            <p className={styles.hint}>{t('programmes.itinerary.onePerLine')}</p>
          </div>
          <div>
            <label className={styles.label} htmlFor={`day-${String(index)}-acts-ar`}>
              {t('programmes.itinerary.thingsToDoAr')}
            </label>
            <textarea
              className={styles.textarea}
              id={`day-${String(index)}-acts-ar`}
              dir="rtl"
              rows={3}
              defaultValue={linesToText(programme.itinerary[index]?.thingsToDo.ar ?? [])}
              {...register(`days.${index}.thingsToDo.ar` as const, { setValueAs: textToLines })}
            />
          </div>

          {/* Language-neutral: where it is, when it starts, how long it takes. */}
          <div className={styles.facts}>
            <Field
              id={`day-${String(index)}-place`}
              label={t('programmes.itinerary.place')}
              dir="ltr"
              hint={t('programmes.itinerary.placeHint')}
              {...register(`days.${index}.placeSlug` as const, {
                setValueAs: (value: unknown) => (typeof value === 'string' && value !== '' ? value : null),
              })}
            />
            <Field
              id={`day-${String(index)}-start`}
              label={t('programmes.itinerary.startTime')}
              type="time"
              dir="ltr"
              {...register(`days.${index}.startTime` as const, {
                setValueAs: (value: unknown) => (typeof value === 'string' && value !== '' ? value : null),
              })}
            />
            <Field
              id={`day-${String(index)}-length`}
              label={t('programmes.itinerary.length')}
              type="number"
              min={0}
              step={0.5}
              {...register(`days.${index}.length` as const, {
                setValueAs: (value: unknown) => {
                  const asNumber = Number(value);

                  return value === '' || Number.isNaN(asNumber) ? null : asNumber;
                },
              })}
            />
            <div>
              <label className={styles.label} htmlFor={`day-${String(index)}-unit`}>
                {t('programmes.itinerary.lengthUnit')}
              </label>
              <select
                className={styles.select}
                id={`day-${String(index)}-unit`}
                {...register(`days.${index}.lengthUnit` as const, {
                  setValueAs: (value: unknown) => (value === 'hours' || value === 'minutes' ? value : null),
                })}
              >
                <option value="">{t('programmes.itinerary.noUnit')}</option>
                <option value="hours">{t('programmes.itinerary.hours')}</option>
                <option value="minutes">{t('programmes.itinerary.minutes')}</option>
              </select>
            </div>
          </div>
        </fieldset>
      ))}

      <div className={styles.actions}>
        <Button
          type="button"
          variant="quiet"
          onClick={() =>
            append({
              title: { en: '', ar: '' },
              body: null,
              whyWorthIt: null,
              thingsToDo: { en: [], ar: [] },
              placeSlug: null,
              startTime: null,
              length: null,
              lengthUnit: null,
            })
          }
        >
          {t('programmes.itinerary.addDay')}
        </Button>
        <Button type="submit" disabled={isSubmitting}>
          {t('programmes.form.save')}
        </Button>
      </div>
    </form>
  );
}
