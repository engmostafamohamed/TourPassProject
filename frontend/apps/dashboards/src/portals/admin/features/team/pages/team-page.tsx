import { translationKeyFor } from '@tourpass/api-client';
import { ErrorMessage } from '@tourpass/ui';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useLoaderData, useRevalidator } from 'react-router';

import { useSession } from '@/platform/auth/use-session';
import type { StaffSession } from '@/portals/admin/features/auth';

import { disableStaff, type TeamData, updateStaff } from '../api';
import { InviteForm } from '../components/invite-form';
import { TeamTable } from '../components/team-table';
import { ROLES_PATH } from '../paths';
import styles from './team-page.module.css';

/**
 * The team (`UC-S20`), which is the `team` section's page.
 *
 * The data comes from the route's **loader**, and a change is followed by `revalidate()` rather
 * than by a second copy of the fetch: the router re-runs the loader it already has, so there is
 * one place that knows how this page is read. Every refusal is the server's, shown as it came —
 * this screen decides nothing.
 */
export function TeamPage() {
  const { t } = useTranslation();
  const me = useSession<StaffSession>();
  const { staff, roles } = useLoaderData<TeamData>();
  const { revalidate } = useRevalidator();
  const [failure, setFailure] = useState<unknown>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  /** One place that runs a change and re-reads, so the screen never holds a stale answer. */
  async function change(id: string, work: () => Promise<unknown>) {
    setFailure(null);
    setBusyId(id);

    try {
      await work();
    } catch (error) {
      setFailure(error);
      return;
    } finally {
      setBusyId(null);
    }

    await revalidate();
  }

  return (
    <div className={styles.page}>
      <div className={styles.heading}>
        <h1 className={styles.title}>{t('staff.title')}</h1>
        <Link to={ROLES_PATH}>{t('staff.toRoles')}</Link>
      </div>

      <p className={styles.note}>{t('staff.note')}</p>

      <ErrorMessage>
        {failure === null ? null : t(translationKeyFor(failure), { defaultValue: t('errors.UNKNOWN') })}
      </ErrorMessage>

      <div className={styles.columns}>
        <TeamTable
          staff={staff}
          roles={roles}
          me={me.id}
          busyId={busyId}
          onRole={(id, roleId) => void change(id, () => updateStaff(id, { roleId }))}
          onUnlock={(id) => void change(id, () => updateStaff(id, { unlock: true }))}
          onDisable={(member) => {
            // Asked before it is done, because it ends every session that person holds at once
            // and there is no "enable" to undo it with.
            if (!globalThis.confirm(t('staff.confirmDisable', { name: member.name }))) return;
            void change(member.id, () => disableStaff(member.id));
          }}
        />

        <InviteForm roles={roles} onInvited={() => void revalidate()} />
      </div>
    </div>
  );
}
