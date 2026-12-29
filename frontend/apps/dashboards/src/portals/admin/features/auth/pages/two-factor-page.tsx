import { useTranslation } from 'react-i18next';
import { Navigate, useLocation } from 'react-router';

import { AuthCard } from '@/platform/layout/auth-card';
import { SIGN_IN_PATH } from '@/platform/routing/return-to';

import { TwoFactorForm } from '../components/two-factor-form';
import { handedChallenge } from '../handed-challenge';

/**
 * Where the six digits are typed.
 *
 * Reached only from the password step, which hands over the challenge in the router's state.
 * A reload, a bookmark or somebody typing the address goes back to the password — there is
 * nothing to spend here, and a form that cannot work is worse than a redirect.
 */
export function TwoFactorPage() {
  const { t } = useTranslation();
  const { state } = useLocation();
  const handed = handedChallenge(state);

  if (handed === null) return <Navigate to={SIGN_IN_PATH} replace />;

  return (
    <AuthCard title={t('twoFactor.title')} intro={t('twoFactor.intro')}>
      <TwoFactorForm challengeToken={handed.challengeToken} next={handed.next} />
    </AuthCard>
  );
}
