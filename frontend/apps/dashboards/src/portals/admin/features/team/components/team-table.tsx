import { Button } from '@tourpass/ui';
import { useTranslation } from 'react-i18next';

import { useLanguage } from '@/platform/i18n/use-language';

import type { Role, StaffMember } from '../api';
import styles from './team-table.module.css';

/**
 * The team, and what can be done to each person (`UC-S20`).
 *
 * **Which buttons appear is a courtesy and never the control.** The server refuses a change it
 * will not make whatever this draws — somebody may not disable themselves, may not touch an owner
 * unless they are one, and may not hand out a role that reaches further than their own. Drawing
 * a disabled button instead would invite *"why can I not do this?"* on a row where the answer is
 * "you are looking at your own account".
 */
export function TeamTable({
  staff,
  roles,
  me,
  busyId,
  onRole,
  onUnlock,
  onDisable,
}: {
  staff: readonly StaffMember[];
  roles: readonly Role[];
  me: string;
  busyId: string | null;
  onRole: (id: string, roleId: string) => void;
  onUnlock: (id: string) => void;
  onDisable: (member: StaffMember) => void;
}) {
  const { t } = useTranslation();
  const language = useLanguage();

  if (staff.length === 0) return <p className={styles.empty}>{t('staff.none')}</p>;

  return (
    <table className={styles.table}>
      <thead>
        <tr>
          <th className={styles.head} scope="col">
            {t('staff.person')}
          </th>
          <th className={styles.head} scope="col">
            {t('staff.status')}
          </th>
          <th className={styles.head} scope="col">
            {t('staff.role')}
          </th>
          <th className={styles.head} scope="col">
            {t('staff.lastSeen')}
          </th>
          <th className={styles.head} scope="col">
            {t('staff.actions')}
          </th>
        </tr>
      </thead>

      <tbody>
        {staff.map((member) => (
          <tr key={member.id}>
            <td className={styles.cell}>
              <span className={styles.name}>{member.name}</span>
              {/* An address reads left to right inside an Arabic page. */}
              <br />
              <span className={styles.email} dir="ltr">
                {member.email}
              </span>
            </td>

            <td className={styles.cell}>
              <span className={`${styles.status} ${styles[member.status]}`}>
                {t(`staff.statuses.${member.status}`)}
              </span>
            </td>

            <td className={styles.cell}>
              <label className={styles.email} htmlFor={`role-${member.id}`}>
                {t('staff.role')}
              </label>
              <br />
              <select
                className={styles.role}
                id={`role-${member.id}`}
                value={roles.find((role) => role.code === member.roleCode)?.id ?? ''}
                disabled={busyId === member.id}
                onChange={(event) => {
                  onRole(member.id, event.target.value);
                }}
              >
                {roles.map((role) => (
                  <option key={role.id} value={role.id}>
                    {role.name[language]}
                  </option>
                ))}
              </select>
            </td>

            <td className={styles.cell}>
              {member.lastLoginAt === null ? t('staff.never') : member.lastLoginAt.slice(0, 10)}
            </td>

            <td className={styles.cell}>
              <div className={styles.actions}>
                {member.status === 'locked' ? (
                  <Button
                    type="button"
                    busy={busyId === member.id}
                    busyLabel={t('staff.working')}
                    onClick={() => {
                      onUnlock(member.id);
                    }}
                  >
                    {t('staff.unlock')}
                  </Button>
                ) : null}

                {member.status !== 'disabled' && member.id !== me ? (
                  <Button
                    type="button"
                    busy={busyId === member.id}
                    busyLabel={t('staff.working')}
                    onClick={() => {
                      onDisable(member);
                    }}
                  >
                    {t('staff.disable')}
                  </Button>
                ) : null}
              </div>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
