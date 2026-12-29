import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

import { LanguageSwitch } from '@/platform/i18n/language-switch';

import styles from './auth-card.module.css';

/**
 * The frame every page somebody can reach without a session wears.
 *
 * One column, 390px upward, and the language switch at the top — a visitor who cannot read the
 * form cannot be asked to sign in before changing the language.
 *
 * Lifted out of `sign-in-page.tsx` by `TP-425`, which added the two a forgotten password needs.
 * `CLAUDE.md` asks for no abstraction before its second use: those were the second and the third.
 *
 * Moved here from the client portal by `TP-54`, when the admin's own sign-in needed the same
 * frame. It is in `platform/` rather than in one portal's `features/` because `D34` is explicit
 * that no portal imports another's code — a shared frame has to sit above both of them, next to
 * the language switch it already draws.
 */
export function AuthCard({
  title,
  intro,
  children,
  footnote,
}: {
  title: string;
  intro: string;
  children: ReactNode;
  /** Whatever goes under the form: a sentence, a link, or both. */
  footnote?: ReactNode;
}) {
  const { t } = useTranslation();

  return (
    <main className={styles.page}>
      <div className={styles.card}>
        <header className={styles.header}>
          <p className={styles.brand}>{t('appName')}</p>
          <LanguageSwitch />
        </header>

        <h1 className={styles.title}>{title}</h1>
        <p className={styles.intro}>{intro}</p>

        {children}

        {footnote === undefined ? null : <footer className={styles.footnote}>{footnote}</footer>}
      </div>
    </main>
  );
}
