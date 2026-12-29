import { Button } from '@tourpass/ui';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router';

import { useSession } from '@/platform/auth/use-session';

import { LanguageSwitch } from '@/platform/i18n/language-switch';
import { SIGN_IN_PATH } from '@/platform/routing/return-to';

import { signOut, type Session } from '@/portals/client/features/auth';
import { INVOICES_PATH } from '@/portals/client/features/invoices';

import styles from './home-page.module.css';

/**
 * The one page behind the guard (`D44`).
 *
 * It proves the flow and nothing more: somebody is signed in, this is who, and here is the way
 * out. The real dashboard — next trip, amount due, notifications, points — is `TP-49` onward,
 * and the tab bar arrives with the first page that has something to show. Building the shell now
 * would be navigation to empty rooms.
 */
export function HomePage() {
  const { t } = useTranslation();
  const session = useSession<Session>();
  const navigate = useNavigate();
  const [leaving, setLeaving] = useState(false);

  async function leave() {
    setLeaving(true);

    try {
      await signOut();
    } finally {
      // Even if the call failed, send them to the form. A session that would not end is a worse
      // thing to leave somebody sitting in front of than one more sign-in.
      await navigate(SIGN_IN_PATH, { replace: true });
    }
  }

  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <h1 className={styles.title}>{t('home.title', { name: session.firstName })}</h1>
        <LanguageSwitch />
      </header>

      <p className={styles.intro}>{t('home.intro')}</p>

      <p className={styles.who}>{t('home.signedInAs', { email: session.email })}</p>

      {/* One link, not a tab bar: `D44`'s line is that navigation leads somewhere, and the
          invoice list is the first page here that is not reached from an email. */}
      <p className={styles.links}>
        <Link className={styles.link} to={INVOICES_PATH}>
          {t('home.invoices')}
        </Link>
      </p>

      <Button
        type="button"
        variant="quiet"
        busy={leaving}
        busyLabel={t('home.signingOut')}
        onClick={() => void leave()}
      >
        {t('home.signOut')}
      </Button>
    </main>
  );
}
