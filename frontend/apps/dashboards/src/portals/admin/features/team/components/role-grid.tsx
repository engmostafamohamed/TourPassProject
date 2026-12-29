import { translationKeyFor } from '@tourpass/api-client';
import { Button, ErrorMessage } from '@tourpass/ui';
import { Fragment, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { useLanguage } from '@/platform/i18n/use-language';

import { replacePermissions, type Role, type SectionLevels } from '../api';
import styles from './role-grid.module.css';

/**
 * What each role reaches, section by section (`UC-S20` criterion 1).
 *
 * **Every choice on this screen comes from the server.** `sections` says which levels a section
 * can be granted at all — read from the permission catalogue, so a section with no action at
 * level 2 does not offer one — and the grid itself is rebuilt from the role's grants on every
 * read, which is what makes the screen and the permission guard the same answer rather than two.
 *
 * A built-in role is shown and not editable, because *why can I not change the owner* is better
 * answered by the sentence than by a missing row.
 */
export function RoleGrid({
  role,
  sections,
  onSaved,
}: {
  role: Role;
  sections: readonly SectionLevels[];
  onSaved: () => void;
}) {
  const { t } = useTranslation();
  const language = useLanguage();
  const [levels, setLevels] = useState<Record<string, number>>({ ...role.levels });
  const [failure, setFailure] = useState<unknown>(null);
  const [saving, setSaving] = useState(false);

  async function save() {
    setFailure(null);
    setSaving(true);

    try {
      await replacePermissions(role.id, levels);
    } catch (error) {
      setFailure(error);
      return;
    } finally {
      setSaving(false);
    }

    onSaved();
  }

  return (
    <section className={styles.role}>
      <div className={styles.heading}>
        <h3 className={styles.title}>{role.name[language]}</h3>
        <span className={styles.held}>{t('roles.held', { count: role.staffCount })}</span>
      </div>

      <ErrorMessage>
        {failure === null ? null : t(translationKeyFor(failure), { defaultValue: t('errors.UNKNOWN') })}
      </ErrorMessage>

      <div className={styles.sections}>
        {sections.map((entry) => (
          <Fragment key={entry.section}>
            <span className={entry.levels.length === 0 ? styles.fixed : styles.section}>
              {t(`sections.${entry.section}`)}
            </span>

            {entry.levels.length === 0 ? (
              // Nothing in this section needs a level yet, so there is nothing to grant: a
              // dropdown here would store a level the guard reads back as hidden.
              <span className={styles.fixed}>{t('roles.nothingYet')}</span>
            ) : (
              <select
                className={styles.level}
                id={`${role.id}-${entry.section}`}
                aria-label={t('roles.levelFor', { section: t(`sections.${entry.section}`) })}
                value={levels[entry.section] ?? 0}
                disabled={role.system}
                onChange={(event) => {
                  setLevels({ ...levels, [entry.section]: Number(event.target.value) });
                }}
              >
                <option value={0}>{t('roles.levels.0')}</option>
                {entry.levels
                  .slice()
                  .sort((a, b) => a - b)
                  .map((level) => (
                    <option key={level} value={level}>
                      {t(`roles.levels.${String(level)}`)}
                    </option>
                  ))}
              </select>
            )}
          </Fragment>
        ))}
      </div>

      {role.system ? (
        <p className={styles.builtIn}>{t('roles.builtIn')}</p>
      ) : (
        <div className={styles.save}>
          <Button type="button" busy={saving} busyLabel={t('roles.saving')} onClick={() => void save()}>
            {t('roles.save')}
          </Button>
        </div>
      )}
    </section>
  );
}
