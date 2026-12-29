import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useLocation } from 'react-router';

import { SIGN_IN_PATH } from '@/platform/routing/return-to';

import { AuthCard } from '@/platform/layout/auth-card';
import { ResetPasswordForm } from '../components/reset-password-form';
import { emailHandedOver } from '../handed-email';
import { FORGOT_PASSWORD_PATH } from '../paths';

/**
 * Spending the code (`UC-B16`, `TP-425`).
 *
 * **The address the emailed button opens**, so it has to stand on its own: somebody arriving
 * from their inbox has no router state and is asked for their address along with the code.
 *
 * It does not sign anybody in afterwards, and it cannot — the reset revokes every session on
 * every device, this browser's included. A reset that left another browser signed in would be
 * theatre, so the last thing this page does is point at the sign-in form.
 */
export function ResetPasswordPage() {
  const { t } = useTranslation();
  const location = useLocation();
  const [done, setDone] = useState(false);

  const email = emailHandedOver(location.state);

  if (done) {
    return (
      <AuthCard title={t('resetPassword.doneTitle')} intro={t('resetPassword.doneIntro')}>
        <p>
          <Link to={SIGN_IN_PATH}>{t('resetPassword.goToSignIn')}</Link>
        </p>
      </AuthCard>
    );
  }

  return (
    <AuthCard
      title={t('resetPassword.title')}
      intro={t('resetPassword.intro')}
      footnote={
        <>
          <p>
            <Link to={FORGOT_PASSWORD_PATH}>{t('resetPassword.noCode')}</Link>
          </p>
          <p>
            <Link to={SIGN_IN_PATH}>{t('forgotPassword.backToSignIn')}</Link>
          </p>
        </>
      }
    >
      <ResetPasswordForm email={email} onDone={() => setDone(true)} />
    </AuthCard>
  );
}
