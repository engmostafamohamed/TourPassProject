import { Button, ErrorMessage, Field } from '@tourpass/ui';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';

import { zodResolver } from '@/platform/forms/zod-resolver';

import { PASSWORD_MIN_LENGTH, type ResetPasswordValues, resetPasswordSchema, setNewPassword } from '../api';
import { RESET_CODE_LENGTH } from '../paths';
import { resetCodeMessageKey } from '../reset-code-message';

/**
 * The code from the email, and the password to use from now on (`TP-425`).
 *
 * The address is asked for again rather than assumed: the emailed button opens this page
 * directly, so somebody arriving from their inbox has no answer in hand. It is prefilled when
 * they came from the step before, which is the common path and saves them typing it twice.
 */
export function ResetPasswordForm({ email, onDone }: { email?: string; onDone: () => void }) {
  const { t } = useTranslation();
  const [failure, setFailure] = useState<unknown>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ResetPasswordValues>({
    resolver: zodResolver(resetPasswordSchema),
    mode: 'onBlur',
    defaultValues: { email: email ?? '', code: '', password: '' },
  });

  async function submit(values: ResetPasswordValues) {
    setFailure(null);

    try {
      await setNewPassword(values);
    } catch (error) {
      setFailure(error);
      return;
    }

    onDone();
  }

  return (
    <form onSubmit={(event) => void handleSubmit(submit)(event)} noValidate>
      {/*
        `resetCodeMessageKey`, not `translationKeyFor`: every refusal here carries the same code,
        and the reason beside it is the only thing that says whether to check the digits or ask
        for a new code.
      */}
      <ErrorMessage>
        {failure === null ? null : t(resetCodeMessageKey(failure), { defaultValue: t('errors.UNKNOWN') })}
      </ErrorMessage>

      <Field
        id="email"
        label={t('resetPassword.email')}
        hint={t('resetPassword.emailHint')}
        type="email"
        autoComplete="email"
        dir="ltr"
        error={errors.email === undefined ? undefined : t('errors.emailInvalid')}
        {...register('email')}
      />

      <Field
        id="code"
        label={t('resetPassword.code')}
        hint={t('resetPassword.codeHint')}
        // Not `type="number"`: it strips a leading zero, and `004271` is a code while `4271` is
        // a different one. A text box with a numeric keyboard asks for digits and keeps them.
        type="text"
        inputMode="numeric"
        autoComplete="one-time-code"
        maxLength={RESET_CODE_LENGTH}
        autoFocus
        // Six digits read left to right in every language.
        dir="ltr"
        error={errors.code === undefined ? undefined : t('errors.codeInvalid')}
        {...register('code')}
      />

      <Field
        id="password"
        label={t('resetPassword.password')}
        hint={t('resetPassword.passwordHint', { min: PASSWORD_MIN_LENGTH })}
        type="password"
        // `new-password`, so a password manager offers to store it rather than filling in the
        // old one — which is the one value that is certainly wrong on this screen.
        autoComplete="new-password"
        dir="ltr"
        error={
          errors.password === undefined
            ? undefined
            : t('errors.passwordTooShort', { min: PASSWORD_MIN_LENGTH })
        }
        {...register('password')}
      />

      <Button busy={isSubmitting} busyLabel={t('resetPassword.submitting')}>
        {t('resetPassword.submit')}
      </Button>
    </form>
  );
}
