import { Button, ErrorMessage, Field } from '@tourpass/ui';
import { translationKeyFor } from '@tourpass/api-client';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';

import { zodResolver } from '@/platform/forms/zod-resolver';
import { useLanguage } from '@/platform/i18n/use-language';

import { type InviteValues, inviteSchema, inviteStaff, type Role } from '../api';
import styles from './invite-form.module.css';

/**
 * Asking somebody to join (`UC-S20` criterion 2).
 *
 * **No password is asked for and none is shown.** The prototype's own form makes a temporary one
 * out of the person's name and phone number and prints it on screen — a password anybody who can
 * read the staff list can guess, and one that travels by whatever route the screen is read over.
 * The person sets their own, with an authenticator, from the link.
 */
export function InviteForm({ roles, onInvited }: { roles: readonly Role[]; onInvited: () => void }) {
  const { t } = useTranslation();
  const language = useLanguage();
  const [failure, setFailure] = useState<unknown>(null);
  const [sentTo, setSentTo] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<InviteValues>({
    resolver: zodResolver(inviteSchema),
    mode: 'onBlur',
    defaultValues: { email: '', name: '', roleId: roles[0]?.id ?? '' },
  });

  async function submit(values: InviteValues) {
    setFailure(null);
    setSentTo(null);

    try {
      await inviteStaff(values);
    } catch (error) {
      setFailure(error);
      return;
    }

    setSentTo(values.email);
    reset({ email: '', name: '', roleId: roles[0]?.id ?? '' });
    onInvited();
  }

  return (
    <form className={styles.form} onSubmit={(event) => void handleSubmit(submit)(event)} noValidate>
      <h2 className={styles.title}>{t('staff.invite.title')}</h2>

      <ErrorMessage>
        {failure === null ? null : t(translationKeyFor(failure), { defaultValue: t('errors.UNKNOWN') })}
      </ErrorMessage>

      {sentTo === null ? null : <p className={styles.sent}>{t('staff.invite.sent', { email: sentTo })}</p>}

      <Field
        id="invite-name"
        label={t('staff.invite.name')}
        error={errors.name === undefined ? undefined : t('staff.invite.nameInvalid')}
        {...register('name')}
      />

      <Field
        id="invite-email"
        label={t('staff.invite.email')}
        hint={t('staff.invite.emailHint')}
        type="email"
        autoComplete="off"
        dir="ltr"
        error={errors.email === undefined ? undefined : t('errors.emailInvalid')}
        {...register('email')}
      />

      <div>
        <label className={styles.label} htmlFor="invite-role">
          {t('staff.invite.role')}
        </label>
        <select className={styles.select} id="invite-role" {...register('roleId')}>
          {roles.map((role) => (
            <option key={role.id} value={role.id}>
              {role.name[language]}
            </option>
          ))}
        </select>
      </div>

      <Button busy={isSubmitting} busyLabel={t('staff.invite.sending')}>
        {t('staff.invite.submit')}
      </Button>
    </form>
  );
}
