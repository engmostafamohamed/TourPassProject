import { translationKeyFor } from '@tourpass/api-client';
import { Button, ErrorMessage, Field } from '@tourpass/ui';
import { useState } from 'react';
import { useFieldArray, useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';

import { zodResolver } from '@/platform/forms/zod-resolver';

import {
  type AdminProgramme,
  conflictIn,
  type PoliciesEdits,
  policiesEditsSchema,
  savePolicies,
} from '../api';
import { linesToText, textToLines } from './bilingual-lines';
import styles from './policies-form.module.css';

/**
 * What a programme promises (`UC-S03`, criterion 3).
 *
 * **The free window and the refund steps are alternatives, not layers** (`D59`), and the form says
 * so where somebody will read it: a window of any length answers every step below it, so a
 * programme that sells on steps sets the window to nought. Nothing is hidden or disabled on that
 * basis — the server decides, and a form that greyed the steps out would be a second opinion about
 * a rule it does not own.
 *
 * **The field names are the prototype's** (`peInfoVals`), and not ours to tidy: `freeH` and
 * `rules` are read by `bookingTermsOf`, which snapshots them onto every booking, and by the refund
 * that reads that snapshot. A policy saved under a nicer spelling would type-check, pass its own
 * tests and silently refund nobody.
 */
export function PoliciesForm({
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
  } = useForm<PoliciesEdits>({
    resolver: zodResolver(policiesEditsSchema),
    mode: 'onBlur',
    defaultValues: { policy: programme.policy },
  });

  const tiers = useFieldArray({ control, name: 'policy.rules' });
  const pickups = useFieldArray({ control, name: 'policy.pickups' });
  const faq = useFieldArray({ control, name: 'policy.faq' });

  async function submit(values: PoliciesEdits) {
    setFailure(null);
    setSaved(false);

    try {
      const version = await savePolicies(programme.id, programme.version, values);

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

      <fieldset className={styles.group}>
        <legend className={styles.legend}>{t('programmes.policies.cancellation')}</legend>
        <p className={styles.note}>{t('programmes.policies.cancellationNote')}</p>

        <Field
          id="policy-free-hours"
          label={t('programmes.policies.freeHours')}
          type="number"
          min={0}
          hint={t('programmes.policies.freeHoursHint')}
          error={errors.policy?.freeH === undefined ? undefined : t('programmes.policies.freeHoursInvalid')}
          {...register('policy.freeH', { valueAsNumber: true })}
        />

        {tiers.fields.map((field, index) => (
          <div key={field.id} className={styles.row}>
            <Field
              id={`policy-tier-${String(index)}-days`}
              label={t('programmes.policies.tierDays')}
              type="number"
              min={0}
              {...register(`policy.rules.${index}.days` as const, { valueAsNumber: true })}
            />
            <Field
              id={`policy-tier-${String(index)}-pct`}
              label={t('programmes.policies.tierPct')}
              type="number"
              min={0}
              max={100}
              {...register(`policy.rules.${index}.pct` as const, { valueAsNumber: true })}
            />
            <Button type="button" variant="quiet" onClick={() => tiers.remove(index)}>
              {t('programmes.policies.removeTier')}
            </Button>
          </div>
        ))}

        <div className={styles.actions}>
          <Button type="button" variant="quiet" onClick={() => tiers.append({ days: 30, pct: 50 })}>
            {t('programmes.policies.addTier')}
          </Button>
        </div>
      </fieldset>

      <fieldset className={styles.group}>
        <legend className={styles.legend}>{t('programmes.policies.meeting')}</legend>

        <div className={styles.pair}>
          <Field
            id="policy-meet-en"
            label={t('programmes.policies.meetEn')}
            dir="ltr"
            {...register('policy.meetEn')}
          />
          <Field
            id="policy-meet-ar"
            label={t('programmes.policies.meetAr')}
            dir="rtl"
            {...register('policy.meetAr')}
          />
          <Field
            id="policy-end-en"
            label={t('programmes.policies.endEn')}
            dir="ltr"
            {...register('policy.endEn')}
          />
          <Field
            id="policy-end-ar"
            label={t('programmes.policies.endAr')}
            dir="rtl"
            {...register('policy.endAr')}
          />
          <Field
            id="policy-start"
            label={t('programmes.policies.startTime')}
            type="time"
            dir="ltr"
            {...register('policy.start', {
              setValueAs: (value: unknown) => (typeof value === 'string' && value !== '' ? value : null),
            })}
          />
        </div>

        <div>
          <label className={styles.label} htmlFor="policy-pickup">
            {t('programmes.policies.pickup')}
          </label>
          <input id="policy-pickup" type="checkbox" {...register('policy.pickup')} />
        </div>

        {pickups.fields.map((field, index) => (
          <div key={field.id} className={styles.row}>
            <Field
              id={`policy-pickup-${String(index)}-city`}
              label={t('programmes.policies.pickupCity')}
              dir="ltr"
              hint={t('programmes.policies.pickupCityHint')}
              {...register(`policy.pickups.${index}.citySlug` as const)}
            />
            <Field
              id={`policy-pickup-${String(index)}-en`}
              label={t('programmes.policies.pickupWhereEn')}
              dir="ltr"
              {...register(`policy.pickups.${index}.text.en` as const)}
            />
            <Field
              id={`policy-pickup-${String(index)}-ar`}
              label={t('programmes.policies.pickupWhereAr')}
              dir="rtl"
              {...register(`policy.pickups.${index}.text.ar` as const)}
            />
            <Field
              id={`policy-pickup-${String(index)}-time`}
              label={t('programmes.policies.pickupTime')}
              type="time"
              dir="ltr"
              {...register(`policy.pickups.${index}.time` as const, {
                setValueAs: (value: unknown) => (typeof value === 'string' && value !== '' ? value : null),
              })}
            />
            <Button type="button" variant="quiet" onClick={() => pickups.remove(index)}>
              {t('programmes.policies.removePickup')}
            </Button>
          </div>
        ))}

        <div className={styles.actions}>
          <Button
            type="button"
            variant="quiet"
            onClick={() => pickups.append({ citySlug: '', text: { en: '', ar: '' }, time: null })}
          >
            {t('programmes.policies.addPickup')}
          </Button>
        </div>
      </fieldset>

      <fieldset className={styles.group}>
        <legend className={styles.legend}>{t('programmes.policies.howItRuns')}</legend>

        <div className={styles.pair}>
          <div>
            <label className={styles.label} htmlFor="policy-style">
              {t('programmes.policies.style')}
            </label>
            <select className={styles.select} id="policy-style" {...register('policy.style')}>
              <option value="shared">{t('programmes.policies.styleShared')}</option>
              <option value="private">{t('programmes.policies.stylePrivate')}</option>
            </select>
          </div>
          <div>
            <label className={styles.label} htmlFor="policy-level">
              {t('programmes.policies.level')}
            </label>
            <select className={styles.select} id="policy-level" {...register('policy.level')}>
              <option value="easy">{t('programmes.policies.levelEasy')}</option>
              <option value="moderate">{t('programmes.policies.levelModerate')}</option>
              <option value="hard">{t('programmes.policies.levelHard')}</option>
            </select>
          </div>
          <Field
            id="policy-group-max"
            label={t('programmes.policies.groupMax')}
            type="number"
            min={1}
            {...register('policy.groupMax', {
              setValueAs: (value: unknown) => (value === '' ? null : Number(value)),
            })}
          />
          <Field
            id="policy-min-age"
            label={t('programmes.policies.minAge')}
            type="number"
            min={0}
            {...register('policy.minAge', {
              setValueAs: (value: unknown) => (value === '' ? null : Number(value)),
            })}
          />
        </div>

        <div>
          <label className={styles.label} htmlFor="policy-langs">
            {t('programmes.policies.langs')}
          </label>
          <textarea
            className={styles.textarea}
            id="policy-langs"
            dir="ltr"
            rows={2}
            defaultValue={linesToText(programme.policy.langs)}
            {...register('policy.langs', { setValueAs: textToLines })}
          />
          <p className={styles.hint}>{t('programmes.policies.langsHint')}</p>
        </div>
      </fieldset>

      <fieldset className={styles.group}>
        <legend className={styles.legend}>{t('programmes.policies.beforeYouGo')}</legend>

        <div className={styles.pair}>
          <div>
            <label className={styles.label} htmlFor="policy-bring-en">
              {t('programmes.policies.bringEn')}
            </label>
            <textarea
              className={styles.textarea}
              id="policy-bring-en"
              dir="ltr"
              rows={4}
              defaultValue={linesToText(programme.policy.bringEn)}
              {...register('policy.bringEn', { setValueAs: textToLines })}
            />
            <p className={styles.hint}>{t('programmes.itinerary.onePerLine')}</p>
          </div>
          <div>
            <label className={styles.label} htmlFor="policy-bring-ar">
              {t('programmes.policies.bringAr')}
            </label>
            <textarea
              className={styles.textarea}
              id="policy-bring-ar"
              dir="rtl"
              rows={4}
              defaultValue={linesToText(programme.policy.bringAr)}
              {...register('policy.bringAr', { setValueAs: textToLines })}
            />
          </div>
          <div>
            <label className={styles.label} htmlFor="policy-access-en">
              {t('programmes.policies.accessEn')}
            </label>
            <textarea
              className={styles.textarea}
              id="policy-access-en"
              dir="ltr"
              rows={3}
              {...register('policy.accessEn')}
            />
          </div>
          <div>
            <label className={styles.label} htmlFor="policy-access-ar">
              {t('programmes.policies.accessAr')}
            </label>
            <textarea
              className={styles.textarea}
              id="policy-access-ar"
              dir="rtl"
              rows={3}
              {...register('policy.accessAr')}
            />
          </div>
          <div>
            <label className={styles.label} htmlFor="policy-season-en">
              {t('programmes.policies.seasonEn')}
            </label>
            <textarea
              className={styles.textarea}
              id="policy-season-en"
              dir="ltr"
              rows={3}
              {...register('policy.seasonEn')}
            />
          </div>
          <div>
            <label className={styles.label} htmlFor="policy-season-ar">
              {t('programmes.policies.seasonAr')}
            </label>
            <textarea
              className={styles.textarea}
              id="policy-season-ar"
              dir="rtl"
              rows={3}
              {...register('policy.seasonAr')}
            />
          </div>
          <div>
            <label className={styles.label} htmlFor="policy-note-en">
              {t('programmes.policies.noteEn')}
            </label>
            <textarea
              className={styles.textarea}
              id="policy-note-en"
              dir="ltr"
              rows={3}
              {...register('policy.noteEn')}
            />
          </div>
          <div>
            <label className={styles.label} htmlFor="policy-note-ar">
              {t('programmes.policies.noteAr')}
            </label>
            <textarea
              className={styles.textarea}
              id="policy-note-ar"
              dir="rtl"
              rows={3}
              {...register('policy.noteAr')}
            />
          </div>
        </div>
      </fieldset>

      <fieldset className={styles.group}>
        <legend className={styles.legend}>{t('programmes.policies.questions')}</legend>

        {faq.fields.map((field, index) => (
          <div key={field.id} className={styles.pair}>
            <Field
              id={`policy-faq-${String(index)}-q-en`}
              label={t('programmes.policies.questionEn')}
              dir="ltr"
              {...register(`policy.faq.${index}.question.en` as const)}
            />
            <Field
              id={`policy-faq-${String(index)}-q-ar`}
              label={t('programmes.policies.questionAr')}
              dir="rtl"
              {...register(`policy.faq.${index}.question.ar` as const)}
            />
            <Field
              id={`policy-faq-${String(index)}-a-en`}
              label={t('programmes.policies.answerEn')}
              dir="ltr"
              {...register(`policy.faq.${index}.answer.en` as const)}
            />
            <Field
              id={`policy-faq-${String(index)}-a-ar`}
              label={t('programmes.policies.answerAr')}
              dir="rtl"
              {...register(`policy.faq.${index}.answer.ar` as const)}
            />
            <Button type="button" variant="quiet" onClick={() => faq.remove(index)}>
              {t('programmes.policies.removeQuestion')}
            </Button>
          </div>
        ))}

        <div className={styles.actions}>
          <Button
            type="button"
            variant="quiet"
            onClick={() => faq.append({ question: { en: '', ar: '' }, answer: { en: '', ar: '' } })}
          >
            {t('programmes.policies.addQuestion')}
          </Button>
        </div>
      </fieldset>

      <div className={styles.actions}>
        <Button type="submit" disabled={isSubmitting}>
          {t('programmes.form.save')}
        </Button>
      </div>
    </form>
  );
}
