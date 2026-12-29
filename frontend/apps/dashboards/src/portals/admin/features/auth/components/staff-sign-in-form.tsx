import { translationKeyFor } from '@tourpass/api-client';
import { Button, ErrorMessage, Field } from '@tourpass/ui';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { useNavigate, useSearchParams } from 'react-router';

import { zodResolver } from '@/platform/forms/zod-resolver';
import { returnTo } from '@/platform/routing/return-to';

import { type StaffSignInValues, staffSignInSchema, startStaffSignIn } from '../api';
import { VERIFY_PATH } from '../paths';

/**
 * Step one: the work address and the password.
 *
 * **Ported, not designed — and `D44` is about the other portal.** The client app really has no
 * sign-in screen, which is why `TP-272`'s was written from nothing; the *admin* has one, and
 * `design/admin-strings.js` carries its copy in both languages (`liTitle`, `liBody`, `liEmail`,
 * `liPass`, `liBtn`). Those are the words here. The second step's come from `ax2fa*` in the same
 * file, which is the agent portal's two-step screen.
 *
 * **Three of the prototype's own controls are deliberately left out.** `liDemo` fills the form
 * from a list of demo accounts, which is the static-staff-logins shortcut `CLAUDE.md` names;
 * `liRemember` offers to keep the device signed in, and how long a session lasts is the server's
 * to decide (`D13`); and `liBack` links to the website, whose address is in no variable this
 * bundle is given — a hard-coded one would be the thing the URL rule exists to stop.
 *
 * **It never lands on the dashboard from here** when a code is required. The challenge is handed
 * to the next screen through the router's own state and not through the address bar: a token in
 * a URL is a token in the browser's history, in a bookmark and in whatever the next page links to.
 */
export function StaffSignInForm() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [search] = useSearchParams();
  const [failure, setFailure] = useState<unknown>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<StaffSignInValues>({
    resolver: zodResolver(staffSignInSchema),
    // Checked when they leave a box, not on every keystroke.
    mode: 'onBlur',
  });

  async function submit(values: StaffSignInValues) {
    setFailure(null);

    let started;
    try {
      started = await startStaffSignIn(values);
    } catch (error) {
      setFailure(error);
      return;
    }

    if (started.next === 'verify') {
      await navigate(VERIFY_PATH, {
        replace: true,
        state: { challengeToken: started.challengeToken, next: search.toString() },
      });
      return;
    }

    // No second factor: this request already signed them in.
    await navigate(returnTo(search), { replace: true });
  }

  return (
    <form onSubmit={(event) => void handleSubmit(submit)(event)} noValidate>
      {/*
        The sentence comes from the error's **code**, never from the server's `title` — that is
        English and written for a log. An unknown code falls back, so a new code on the backend
        never prints `errors.WHATEVER` on somebody's screen.
      */}
      <ErrorMessage>
        {failure === null ? null : t(translationKeyFor(failure), { defaultValue: t('errors.UNKNOWN') })}
      </ErrorMessage>

      <Field
        id="email"
        label={t('staffSignIn.email')}
        hint={t('staffSignIn.emailHint')}
        type="email"
        autoComplete="username"
        autoFocus
        // Always left-to-right: an address is Latin text even on an Arabic page, and rendering it
        // right-to-left puts the dot and the domain in the wrong order on screen.
        dir="ltr"
        error={errors.email === undefined ? undefined : t('errors.emailInvalid')}
        {...register('email')}
      />

      <Field
        id="password"
        label={t('staffSignIn.password')}
        type="password"
        autoComplete="current-password"
        dir="ltr"
        error={errors.password === undefined ? undefined : t('errors.passwordRequired')}
        {...register('password')}
      />

      <Button busy={isSubmitting} busyLabel={t('staffSignIn.submitting')}>
        {t('staffSignIn.submit')}
      </Button>
    </form>
  );
}
