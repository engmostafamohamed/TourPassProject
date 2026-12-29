import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';

import { SIGN_IN_PATH } from '@/platform/routing/return-to';

import { AuthCard } from '@/platform/layout/auth-card';
import { ForgotPasswordForm } from '../components/forgot-password-form';
import { RESET_PASSWORD_PATH } from '../paths';

/**
 * Asking for a code (`UC-B16`, `TP-425`).
 *
 * Two states, and the second one is the careful half. The server answers 204 for an address with
 * no account, a blocked account and somebody who has asked too often, so this page may not say
 * *"we have sent you a code"* — it says *if*. A page that confirmed the address would answer, for
 * anybody who cared to ask, which email addresses have booked a trip to Egypt (Law 151 of 2020).
 */
export function ForgotPasswordPage() {
  const { t } = useTranslation();
  const [sentTo, setSentTo] = useState<string | null>(null);

  if (sentTo !== null) {
    return (
      <AuthCard
        title={t('forgotPassword.sentTitle')}
        intro={t('forgotPassword.sentIntro')}
        footnote={
          <p>
            <Link to={SIGN_IN_PATH}>{t('forgotPassword.backToSignIn')}</Link>
          </p>
        }
      >
        {/*
          The address travels in the router's own state and never in the query string: it is in
          the browser's history, in the referrer of anything the next page loads, and in any log
          between here and there.
        */}
        <p>
          <Link to={RESET_PASSWORD_PATH} state={{ email: sentTo }}>
            {t('forgotPassword.enterCode')}
          </Link>
        </p>
        <p>{t('forgotPassword.sentNewest')}</p>
      </AuthCard>
    );
  }

  return (
    <AuthCard
      title={t('forgotPassword.title')}
      intro={t('forgotPassword.intro')}
      footnote={
        <p>
          <Link to={SIGN_IN_PATH}>{t('forgotPassword.backToSignIn')}</Link>
        </p>
      }
    >
      <ForgotPasswordForm onSent={setSentTo} />
    </AuthCard>
  );
}
