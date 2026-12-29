import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';

import { AuthCard } from '@/platform/layout/auth-card';
import { SignInForm } from '../components/sign-in-form';
import { FORGOT_PASSWORD_PATH } from '../paths';

/** The only page of this portal somebody can reach knowing nothing at all. */
export function SignInPage() {
  const { t } = useTranslation();

  return (
    <AuthCard
      title={t('signIn.title')}
      intro={t('signIn.intro')}
      footnote={
        <>
          {/*
            `D44` held this link back until something could send an email. `TP-103` built the
            outbox and the templates and `TP-425` the code, so it is here now — a link to a page
            that sends nothing is worse than no link, because somebody locked out waits for a
            message that is never coming.
          */}
          <p>
            <Link to={FORGOT_PASSWORD_PATH}>{t('forgotPassword.link')}</Link>
          </p>
          <p>{t('signIn.noAccount')}</p>
        </>
      }
    >
      <SignInForm />
    </AuthCard>
  );
}
