import { translationKeyFor } from '@tourpass/api-client';
import { Button, ErrorMessage, Field } from '@tourpass/ui';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { useNavigate, useSearchParams } from 'react-router';

import { zodResolver } from '@/platform/forms/zod-resolver';
import { returnTo } from '@/platform/routing/return-to';

import { type SignInValues, signInSchema, signInWithPassword } from '../api';

/**
 * Email and password, and where they go afterwards.
 *
 * **Designed, not ported** (`D44`): the prototype has no sign-in screen at all — `tp-shell.js`
 * routes `#/app` straight to the dashboard with no gate — so the copy and the layout are ours.
 */
export function SignInForm() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [search] = useSearchParams();
  const [failure, setFailure] = useState<unknown>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<SignInValues>({
    resolver: zodResolver(signInSchema),
    // Checked when they leave a box, not on every keystroke: telling somebody their address is
    // invalid while they are still typing it is telling them off for not having finished.
    mode: 'onBlur',
  });

  async function submit(values: SignInValues) {
    setFailure(null);

    try {
      await signInWithPassword(values);
    } catch (error) {
      setFailure(error);
      return;
    }

    // Where they were headed, or the dashboard. `returnTo` accepts a path on this site and
    // nothing else, so the parameter cannot send them to someone else's copy of this form.
    await navigate(returnTo(search), { replace: true });
  }

  return (
    <form onSubmit={(event) => void handleSubmit(submit)(event)} noValidate>
      {/*
        The sentence comes from the error's **code**, never from the server's `title` — that is
        English and written for a log (`api-client/errors.ts`). An unknown code falls back, so a
        new code on the backend never prints `errors.WHATEVER` on somebody's screen.
      */}
      <ErrorMessage>
        {failure === null ? null : t(translationKeyFor(failure), { defaultValue: t('errors.UNKNOWN') })}
      </ErrorMessage>

      <Field
        id="email"
        label={t('signIn.email')}
        hint={t('signIn.emailHint')}
        type="email"
        autoComplete="email"
        // The first thing a visitor should be typing into, without reaching for the mouse.
        autoFocus
        // Always left-to-right: an address is Latin text even on an Arabic page, and rendering
        // it right-to-left puts the dot and the domain in the wrong order on screen.
        dir="ltr"
        error={errors.email === undefined ? undefined : t('errors.emailInvalid')}
        {...register('email')}
      />

      <Field
        id="password"
        label={t('signIn.password')}
        hint={t('signIn.passwordHint')}
        type="password"
        autoComplete="current-password"
        dir="ltr"
        error={errors.password === undefined ? undefined : t('errors.passwordRequired')}
        {...register('password')}
      />

      <Button busy={isSubmitting} busyLabel={t('signIn.submitting')}>
        {t('signIn.submit')}
      </Button>
    </form>
  );
}
