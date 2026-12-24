import { translationKeyFor } from '@tourpass/api-client';
import { Button, ErrorMessage, Field } from '@tourpass/ui';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';

import { zodResolver } from '@/platform/forms/zod-resolver';

import { type ForgotPasswordValues, askForResetCode, forgotPasswordSchema } from '../api';

/**
 * One address, and a code on its way to it (`TP-425`).
 *
 * **It tells the visitor nothing about whether that address has an account**, because the server
 * tells this form nothing either: every outcome is a 204. The page it hands back to says *if*.
 */
export function ForgotPasswordForm({ onSent }: { onSent: (email: string) => void }) {
  const { t } = useTranslation();
  const [failure, setFailure] = useState<unknown>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ForgotPasswordValues>({
    resolver: zodResolver(forgotPasswordSchema),
    mode: 'onBlur',
  });

  async function submit(values: ForgotPasswordValues) {
    setFailure(null);

    try {
      await askForResetCode(values);
    } catch (error) {
      // The only refusal that reaches here is a rate limit or a network failure. Both are about
      // the moment and neither says anything about the address.
      setFailure(error);
      return;
    }

    onSent(values.email);
  }

  return (
    <form onSubmit={(event) => void handleSubmit(submit)(event)} noValidate>
      <ErrorMessage>
        {failure === null ? null : t(translationKeyFor(failure), { defaultValue: t('errors.UNKNOWN') })}
      </ErrorMessage>

      <Field
        id="email"
        label={t('forgotPassword.email')}
        hint={t('forgotPassword.emailHint')}
        type="email"
        autoComplete="email"
        autoFocus
        // Always left-to-right: an address is Latin text even on an Arabic page, and rendering
        // it right-to-left puts the dot and the domain in the wrong order on screen.
        dir="ltr"
        error={errors.email === undefined ? undefined : t('errors.emailInvalid')}
        {...register('email')}
      />

      <Button busy={isSubmitting} busyLabel={t('forgotPassword.submitting')}>
        {t('forgotPassword.submit')}
      </Button>
    </form>
  );
}
