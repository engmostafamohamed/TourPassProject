import { useTranslation } from 'react-i18next';

import { AuthCard } from '@/platform/layout/auth-card';

import { StaffSignInForm } from '../components/staff-sign-in-form';

/** The only page of the back office somebody can reach knowing nothing at all. */
export function StaffSignInPage() {
  const { t } = useTranslation();

  return (
    <AuthCard
      title={t('staffSignIn.title')}
      intro={t('staffSignIn.intro')}
      // No "forgotten password" link and no "create an account": staff accounts are made by the
      // owner (`TP-72`), and a self-service reset into the back office is a decision nobody has
      // taken — the prototype's own staff screen offers neither either. A link to a page that
      // cannot help is worse than none.
      footnote={<p>{t('staffSignIn.help')}</p>}
    >
      <StaffSignInForm />
    </AuthCard>
  );
}
