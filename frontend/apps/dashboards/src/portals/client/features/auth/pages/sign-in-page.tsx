import { useTranslation } from 'react-i18next';

import { LanguageSwitch } from '@/platform/i18n/language-switch';

import { SignInForm } from '../components/sign-in-form';

import styles from './sign-in-page.module.css';

/**
 * The only page of this portal somebody can reach without a session.
 *
 * One column, 390px upward, and the language switch at the top — a visitor who cannot read the
 * form cannot be asked to sign in before changing the language.
 */
export function SignInPage() {
  const { t } = useTranslation();

  return (
    <main className={styles.page}>
      <div className={styles.card}>
        <header className={styles.header}>
          <p className={styles.brand}>{t('appName')}</p>
          <LanguageSwitch />
        </header>

        <h1 className={styles.title}>{t('signIn.title')}</h1>
        <p className={styles.intro}>{t('signIn.intro')}</p>

        <SignInForm />

        {/*
          No "forgotten password" link. `D44` holds it back until `TP-425` can send an email and
          `D15` has chosen how — a link to a page that sends nothing is worse than no link, since
          somebody locked out would wait for a message that is never coming.
        */}
        <p className={styles.footnote}>{t('signIn.noAccount')}</p>
      </div>
    </main>
  );
}
