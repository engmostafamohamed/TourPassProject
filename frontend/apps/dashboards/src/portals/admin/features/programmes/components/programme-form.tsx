import { translationKeyFor } from '@tourpass/api-client';
import { formatMoney, pickText } from '@tourpass/shared';
import { Button, ErrorMessage, Field } from '@tourpass/ui';
import { useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';

import { zodResolver } from '@/platform/forms/zod-resolver';
import { useLanguage } from '@/platform/i18n/use-language';

import {
  type AdminProgramme,
  conflictIn,
  type ProgrammeEdits,
  programmeEditsSchema,
  type ProgrammeTypeOption,
  saveProgramme,
} from '../api';
import { valuesFrom } from './form-values';
import styles from './programme-form.module.css';

/**
 * The basics of a programme, as the editor saves them (`UC-S02`).
 *
 * **The version is the one piece of state that matters, and it is not a field.** It arrives with
 * the programme, goes back with the save, and comes back again as the new one — so saving twice
 * in a row works without reloading, which is what somebody correcting three things in turn
 * actually does. It is deliberately **not** registered: nobody types a version, and a form
 * refused for a missing one would have no control to put the message beside.
 *
 * **A conflict is a screen and not a sentence.** `onConflict` is handed up rather than rendered
 * here: the page is what decides whether to offer a reload, because that is a decision about the
 * whole window and not about this form. A form that printed "conflict, try again" would send
 * somebody to retype an afternoon's work.
 *
 * Every other refusal is shown **as it came**. The slug being taken, the length contradicting
 * itself, the type not existing — all of those are the server's answers, named by a `code` the
 * catalogue has a sentence for, and this screen decides nothing.
 */
export function ProgrammeForm({
  programme,
  types,
  onSaved,
  onConflict,
}: {
  programme: AdminProgramme;
  types: readonly ProgrammeTypeOption[];
  onSaved: (version: number) => void;
  onConflict: (sent: number, current: number) => void;
}) {
  const { t } = useTranslation();
  const language = useLanguage();
  const [failure, setFailure] = useState<unknown>(null);
  const [savedAt, setSavedAt] = useState<number | null>(null);

  const {
    control,
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ProgrammeEdits>({
    resolver: zodResolver(programmeEditsSchema),
    mode: 'onBlur',
    defaultValues: valuesFrom(programme),
  });

  // What the price in minor units comes to, said back as money. It is the one figure on this form
  // that is easy to get wrong by a factor of a hundred, and a worked example in the copy cannot
  // be both correct about what to type and right about Arabic digits (`TP-103`).
  //
  // `useWatch` and not `watch()`: the latter returns a function React Compiler cannot memoize, so
  // it skips the whole component — which ESLint says out loud and which would be a form that
  // re-renders on every keystroke for no reason.
  const priceMinor = useWatch({ control, name: 'basePriceMinor' });

  async function submit(values: ProgrammeEdits) {
    setFailure(null);
    setSavedAt(null);

    try {
      const version = await saveProgramme(programme.id, programme.version, values);

      setSavedAt(version);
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

      {savedAt === null ? null : <p className={styles.saved}>{t('programmes.form.saved')}</p>}

      <fieldset className={styles.group}>
        <legend className={styles.legend}>{t('programmes.form.identity')}</legend>

        <Field
          id="programme-title-en"
          label={t('programmes.form.titleEn')}
          dir="ltr"
          error={errors.title?.en === undefined ? undefined : t('programmes.form.titleEnInvalid')}
          {...register('title.en')}
        />
        <Field
          id="programme-title-ar"
          label={t('programmes.form.titleAr')}
          dir="rtl"
          hint={t('programmes.form.titleArHint')}
          {...register('title.ar')}
        />
        <div>
          <label className={styles.label} htmlFor="programme-type">
            {t('programmes.form.type')}
          </label>
          <select className={styles.select} id="programme-type" {...register('type')}>
            {types.map((type) => (
              <option key={type.code} value={type.code}>
                {pickText(type.name, language)}
              </option>
            ))}
          </select>
        </div>

        <Field
          id="programme-slug"
          label={t('programmes.form.slug')}
          dir="ltr"
          hint={t('programmes.form.slugHint')}
          error={errors.slug === undefined ? undefined : t('programmes.form.slugInvalid')}
          {...register('slug')}
        />
      </fieldset>

      <fieldset className={styles.group}>
        <legend className={styles.legend}>{t('programmes.form.shape')}</legend>

        <Field
          id="programme-days"
          label={t('programmes.form.days')}
          type="number"
          min={1}
          error={errors.days === undefined ? undefined : t('programmes.form.daysInvalid')}
          {...register('days', { valueAsNumber: true })}
        />
        <Field
          id="programme-nights"
          label={t('programmes.form.nights')}
          type="number"
          min={0}
          hint={t('programmes.form.nightsHint')}
          error={errors.nights === undefined ? undefined : t('programmes.form.nightsInvalid')}
          {...register('nights', { valueAsNumber: true })}
        />
        <Field
          id="programme-price"
          label={t('programmes.form.price', { currency: programme.currency })}
          type="number"
          min={0}
          hint={t('programmes.form.priceHint', {
            amount: formatMoney(Number.isFinite(priceMinor) ? priceMinor : 0, programme.currency, language),
          })}
          error={errors.basePriceMinor === undefined ? undefined : t('programmes.form.priceInvalid')}
          {...register('basePriceMinor', { valueAsNumber: true })}
        />
      </fieldset>

      <fieldset className={styles.group}>
        <legend className={styles.legend}>{t('programmes.form.terms')}</legend>

        <Field
          id="programme-deposit"
          label={t('programmes.form.deposit')}
          type="number"
          min={0}
          max={100}
          error={errors.depositPct === undefined ? undefined : t('programmes.form.depositInvalid')}
          {...register('depositPct', { valueAsNumber: true })}
        />
        <Field
          id="programme-balance"
          label={t('programmes.form.balance')}
          type="number"
          min={0}
          error={errors.balanceDueDays === undefined ? undefined : t('programmes.form.balanceInvalid')}
          {...register('balanceDueDays', { valueAsNumber: true })}
        />
        <Field
          id="programme-reminder"
          label={t('programmes.form.reminder')}
          type="number"
          min={0}
          hint={t('programmes.form.reminderHint')}
          error={errors.reminderDays === undefined ? undefined : t('programmes.form.reminderInvalid')}
          {...register('reminderDays', { valueAsNumber: true })}
        />
      </fieldset>

      <Button busy={isSubmitting} busyLabel={t('programmes.form.saving')}>
        {t('programmes.form.save')}
      </Button>
    </form>
  );
}
