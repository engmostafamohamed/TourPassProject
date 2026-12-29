import { useTranslation } from 'react-i18next';
import { Link, Outlet, useNavigate } from 'react-router';

import { useSession } from '@/platform/auth/use-session';
import { LanguageSwitch } from '@/platform/i18n/language-switch';
import { useLanguage } from '@/platform/i18n/use-language';
import { SIGN_IN_PATH } from '@/platform/routing/return-to';

import { signOutOfAdmin, type StaffSession } from '../../features/auth';
import styles from './admin-shell.module.css';
import { menuFor } from './admin-menu';

/**
 * The frame every signed-in page of the back office wears: who you are, what you may open, and
 * the way out.
 *
 * It renders `<Outlet/>`, so every page inside the guard gets it with no wrapper of its own —
 * and the menu is drawn from the session the guard already loaded, which means it costs no
 * second request and cannot disagree with what the server said a moment ago.
 */
export function AdminShell() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const session = useSession<StaffSession>();
  const menu = menuFor(session.levels);
  // The role's name is **data**, in both languages, so it is picked the way a programme's name
  // is and not looked up in the interface catalogue — a role an owner creates in `TP-72` arrives
  // with its own name and no key to write.
  const language = useLanguage();

  async function leave() {
    await signOutOfAdmin();
    await navigate(SIGN_IN_PATH, { replace: true });
  }

  return (
    <div className={styles.shell}>
      <header className={styles.header}>
        <p className={styles.brand}>{t('admin.name')}</p>

        <div className={styles.who}>
          <span className={styles.name}>{session.name}</span>
          {/* The role, so somebody can see at a glance why a section is missing. */}
          <span className={styles.role}>{session.roleName[language]}</span>
        </div>

        <LanguageSwitch />

        <button type="button" className={styles.signOut} onClick={() => void leave()}>
          {t('admin.signOut')}
        </button>
      </header>

      <div className={styles.body}>
        <nav className={styles.menu} aria-label={t('admin.menu')}>
          <ul className={styles.list}>
            {menu.map((item) => (
              <li key={item.section}>
                <Link className={styles.item} to={item.path}>
                  {t(`sections.${item.section}`)}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <main className={styles.main}>
          <Outlet />
        </main>
      </div>
    </div>
  );
}
