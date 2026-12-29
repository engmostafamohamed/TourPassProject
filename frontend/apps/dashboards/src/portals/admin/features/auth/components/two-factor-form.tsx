import { translationKeyFor } from '@tourpass/api-client';
import { Button, ErrorMessage, Field } from '@tourpass/ui';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';

import { zodResolver } from '@/platform/forms/zod-resolver';
import { returnTo, SIGN_IN_PATH } from '@/platform/routing/return-to';

import { completeStaffSignIn, type TwoFactorValues, twoFactorSchema } from '../api';
import { TOTP_CODE_LENGTH } from '../paths';

/**
 * Step two: the six digits from the authenticator app.
 *
 * **The challenge comes from the router's state, not from the form and not from the address.**
 * The field somebody types into holds the code alone, so there is nothing in this screen a person
 * could paste a token into — and nothing in the URL for a bookmark, a history entry or a referrer
 * header to carry it off in.
 *
 * `TWO_FACTOR_EXPIRED` is the one refusal that is not about the digits: there is nothing left to
 * type a code against, so the screen offers the way back to the password instead of asking for a
 * seventh code against a challenge that is finished.
 */
export function TwoFactorForm({ challengeToken, next }: { challengeToken: string; next: string }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [failure, setFailure] = useState<unknown>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<TwoFactorValues>({
    resolver: zodResolver(twoFactorSchema),
    defaultValues: { challengeToken, code: '' },
    mode: 'onBlur',
  });

  async function submit(values: TwoFactorValues) {
    setFailure(null);

    try {
      await completeStaffSignIn({ ...values, challengeToken });
    } catch (error) {
      setFailure(error);
      return;
    }

    await navigate(returnTo(next), { replace: true });
  }

  const expired = failure !== null && translationKeyFor(failure) === 'errors.TWO_FACTOR_EXPIRED';

  return (
    <form onSubmit={(event) => void handleSubmit(submit)(event)} noValidate>
      <ErrorMessage>
        {failure === null ? null : t(translationKeyFor(failure), { defaultValue: t('errors.UNKNOWN') })}
      </ErrorMessage>

      <Field
        id="code"
        label={t('twoFactor.code')}
        hint={t('twoFactor.codeHint')}
        // `inputMode` and not `type="number"`: a numeric keypad on a phone, without the spinner
        // and the scroll-wheel a number input brings, and without dropping a leading zero.
        inputMode="numeric"
        autoComplete="one-time-code"
        maxLength={TOTP_CODE_LENGTH}
        autoFocus
        // Six digits are read left to right in either language, and in an RTL paragraph they can
        // be reordered on screen — which is the one thing a code must never be.
        dir="ltr"
        error={errors.code === undefined ? undefined : t('errors.totpCodeInvalid')}
        {...register('code')}
      />

      {expired ? (
        <Button type="button" onClick={() => void navigate(SIGN_IN_PATH, { replace: true })}>
          {t('twoFactor.startAgain')}
        </Button>
      ) : (
        <Button busy={isSubmitting} busyLabel={t('twoFactor.submitting')}>
          {t('twoFactor.submit')}
        </Button>
      )}
    </form>
  );
}
