import { translationKeyFor } from '@tourpass/api-client';
import { pickText } from '@tourpass/shared';
import { Button, ErrorMessage, Field } from '@tourpass/ui';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';

import { zodResolver } from '@/platform/forms/zod-resolver';
import { useLanguage } from '@/platform/i18n/use-language';

import { createProgramme, type NewProgramme, newProgrammeSchema, type ProgrammeTypeOption } from '../api';
import { slugify } from '../slug';
import styles from './new-programme-form.module.css';

/**
 * Starting a programme (`UC-S02` criterion 1).
 *
 * **It asks for almost nothing, and that is the prototype's own rule.** `peErrors(f, full)` says
 * in its own comment what is missing "by tab: a draft only needs its English title" — the cities,
 * the length, the seats, the blurb, the itinerary and the price are the `full` list, which is
 * what *publishing* asks for (`TP-60`). A wizard that demanded all of it first is a wizard whose
 * work lives in a spreadsheet until somebody has every answer.
 *
 * **The web address is proposed and never imposed.** Typing the English title fills the slug in
 * from `slugify`, and the field stays the editor's: a slug is in every link anybody has shared,
 * so correcting one silently is the one thing this must not do. The proposal stops the moment
 * somebody edits it by hand, because from then on it is their address and not ours.
 */
export function NewProgrammeForm({
  types,
  onCreated,
}: {
  types: readonly ProgrammeTypeOption[];
  onCreated: (id: string) => void;
}) {
  const { t } = useTranslation();
  const language = useLanguage();
  const [failure, setFailure] = useState<unknown>(null);
  // Whether the address is still ours to propose. One flag, flipped once, never flipped back.
  const [slugIsTheirs, setSlugIsTheirs] = useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    getValues,
    formState: { errors, isSubmitting },
  } = useForm<NewProgramme>({
    resolver: zodResolver(newProgrammeSchema),
    mode: 'onBlur',
    defaultValues: { slug: '', type: types[0]?.code ?? '', title: { en: '', ar: '' } },
  });

  async function submit(values: NewProgramme) {
    setFailure(null);

    try {
      onCreated(await createProgramme(values));
    } catch (error) {
      setFailure(error);
    }
  }

  return (
    <form className={styles.form} onSubmit={(event) => void handleSubmit(submit)(event)} noValidate>
      <ErrorMessage>
        {failure === null ? null : t(translationKeyFor(failure), { defaultValue: t('errors.UNKNOWN') })}
      </ErrorMessage>

      <Field
        id="new-programme-title-en"
        label={t('programmes.new.titleEn')}
        hint={t('programmes.new.titleEnHint')}
        dir="ltr"
        error={errors.title?.en === undefined ? undefined : t('programmes.new.titleEnInvalid')}
        {...register('title.en', {
          onChange: (event: { target: { value: string } }) => {
            if (slugIsTheirs) return;
            setValue('slug', slugify(event.target.value), { shouldValidate: getValues('slug') !== '' });
          },
        })}
      />

      <Field
        id="new-programme-slug"
        label={t('programmes.new.slug')}
        hint={t('programmes.new.slugHint')}
        dir="ltr"
        error={errors.slug === undefined ? undefined : t('programmes.new.slugInvalid')}
        {...register('slug', { onChange: () => setSlugIsTheirs(true) })}
      />

      <div>
        <label className={styles.label} htmlFor="new-programme-type">
          {t('programmes.new.type')}
        </label>
        <select className={styles.select} id="new-programme-type" {...register('type')}>
          {types.map((type) => (
            <option key={type.code} value={type.code}>
              {pickText(type.name, language)}
            </option>
          ))}
        </select>
      </div>

      <p className={styles.note}>{t('programmes.new.note')}</p>

      <Button busy={isSubmitting} busyLabel={t('programmes.new.creating')}>
        {t('programmes.new.submit')}
      </Button>
    </form>
  );
}
