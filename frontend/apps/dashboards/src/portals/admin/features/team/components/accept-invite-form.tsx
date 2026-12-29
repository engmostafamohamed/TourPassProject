import { translationKeyFor } from '@tourpass/api-client';
import { Button, ErrorMessage, Field } from '@tourpass/ui';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';

import { zodResolver } from '@/platform/forms/zod-resolver';
import { useLanguage } from '@/platform/i18n/use-language';

import { acceptInvite, type AcceptInviteValues, acceptInviteSchema, type OpenInvite } from '../api';
import { TOTP_CODE_LENGTH } from '@/portals/admin/features/auth';
import styles from './accept-invite-form.module.css';

/**
 * Setting a password **and** an authenticator, in one step (`UC-S20` criterion 2).
 *
 * The secret is the one the server minted when this page opened, sent back with a code from the
 * app. That round trip is what makes "2FA is on" a fact rather than a column: without the code,
 * the account would be marked as having a second factor nobody can produce.
 *
 * The secret is shown as text as well as handed to an authenticator app, because somebody on a
 * desktop has no camera to scan a code with. It is not a QR image here: drawing one needs a
 * library nothing has asked for (`D29`), and the `otpauth://` link opens the app directly on a
 * phone, which is where most people will read this.
 */
export function AcceptInviteForm({
  token,
  invite,
  onDone,
}: {
  token: string;
  invite: OpenInvite;
  onDone: () => void;
}) {
  const { t } = useTranslation();
  const language = useLanguage();
  const [failure, setFailure] = useState<unknown>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<AcceptInviteValues>({
    resolver: zodResolver(acceptInviteSchema),
    mode: 'onBlur',
    defaultValues: { password: '', code: '', totpSecret: invite.totpSecret },
  });

  async function submit(values: AcceptInviteValues) {
    setFailure(null);

    try {
      await acceptInvite(token, { ...values, totpSecret: invite.totpSecret });
    } catch (error) {
      setFailure(error);
      return;
    }

    onDone();
  }

  return (
    <form className={styles.steps} onSubmit={(event) => void handleSubmit(submit)(event)} noValidate>
      <ErrorMessage>
        {failure === null ? null : t(translationKeyFor(failure), { defaultValue: t('errors.UNKNOWN') })}
      </ErrorMessage>

      <p className={styles.joining}>
        {t('invite.joining', { name: invite.staffName, role: invite.roleName[language] })}
      </p>

      <div className={styles.secret}>
        <p className={styles.secretLabel}>{t('invite.secretLabel')}</p>
        {/* A base32 secret reads left to right in every language. */}
        <p className={styles.secretValue} dir="ltr">
          {invite.totpSecret}
        </p>
        <a href={invite.totpUri}>{t('invite.openApp')}</a>
      </div>

      <Field
        id="invite-password"
        label={t('invite.password')}
        hint={t('invite.passwordHint')}
        type="password"
        autoComplete="new-password"
        dir="ltr"
        error={errors.password === undefined ? undefined : t('invite.passwordInvalid')}
        {...register('password')}
      />

      <Field
        id="invite-code"
        label={t('invite.code')}
        hint={t('invite.codeHint')}
        // Not `type="number"`: it strips a leading zero, and `004271` is a different code.
        type="text"
        inputMode="numeric"
        autoComplete="one-time-code"
        maxLength={TOTP_CODE_LENGTH}
        dir="ltr"
        error={errors.code === undefined ? undefined : t('invite.codeInvalid')}
        {...register('code')}
      />

      <Button busy={isSubmitting} busyLabel={t('invite.submitting')}>
        {t('invite.submit')}
      </Button>
    </form>
  );
}
