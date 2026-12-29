import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';

import { SETTINGS_PANELS } from '@/portals/admin/core/layout';

import styles from './settings-page.module.css';

/**
 * The Settings hub: the panels this person reaches.
 *
 * **It exists because the menu points at it.** `menuFor` builds one address per section, so the
 * `settings` entry is `/settings` — and every panel is underneath it, exactly as it is in the
 * prototype's own hub. Without this page the menu's Settings row would lead to the catch-all,
 * which is the defect `TP-72` found one section over.
 *
 * The list comes from `core/layout`, beside the menu, because a hub that held it would have to
 * import each panel's feature while each panel links back to the hub.
 */
export function SettingsPage() {
  const { t } = useTranslation();

  return (
    <div className={styles.page}>
      <h1 className={styles.title}>{t('settings.title')}</h1>
      <p className={styles.note}>{t('settings.note')}</p>

      <ul className={styles.panels}>
        {SETTINGS_PANELS.map((panel) => (
          <li key={panel.key}>
            <Link className={styles.panel} to={panel.path}>
              <span className={styles.panelTitle}>{t(`${panel.key}.title`)}</span>
              <span className={styles.panelNote}>{t(`${panel.key}.note`)}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
