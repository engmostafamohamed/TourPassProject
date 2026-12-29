import { useTranslation } from 'react-i18next';
import { Link, useLoaderData, useRevalidator } from 'react-router';

import type { TeamData } from '../api';
import { RoleGrid } from '../components/role-grid';
import { TEAM_PATH } from '../paths';
import styles from './team-page.module.css';

/**
 * The roles and what each one reaches (`UC-S20` criterion 1).
 *
 * One grid per role, each saved on its own: a single Save over every role would make one mistake
 * in one section a change to all of them, and the audit log would record it as one event.
 */
export function RolesPage() {
  const { t } = useTranslation();
  const { roles, sections } = useLoaderData<TeamData>();
  const { revalidate } = useRevalidator();

  return (
    <div className={styles.page}>
      <div className={styles.heading}>
        <h1 className={styles.title}>{t('roles.title')}</h1>
        <Link to={TEAM_PATH}>{t('roles.toStaff')}</Link>
      </div>

      <p className={styles.note}>{t('roles.note')}</p>

      {roles.map((role) => (
        <RoleGrid key={role.id} role={role} sections={sections} onSaved={() => void revalidate()} />
      ))}
    </div>
  );
}
