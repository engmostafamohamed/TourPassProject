import { useTranslation } from 'react-i18next';

import styles from './editor-tabs.module.css';
import { EDITOR_TABS, type EditorTab } from './tabs';

/**
 * Which part of a programme the editor is showing (`UC-S03`).
 *
 * It is **buttons and not links**. A tab is not an address here: all four forms are loaded by one
 * read and share one `version`, so moving between them must not leave the page — a planner who
 * filled in three days and clicked "Photographs" would otherwise lose them to a navigation.
 */
export function EditorTabs({
  current,
  onChange,
}: {
  current: EditorTab;
  onChange: (tab: EditorTab) => void;
}) {
  const { t } = useTranslation();

  return (
    // `tablist` with `aria-selected` rather than a list of buttons: a screen reader then says
    // "tab 2 of 4" instead of reading four unrelated buttons, which is what these actually are.
    <div className={styles.tabs} role="tablist" aria-label={t('programmes.tabs.label')}>
      {EDITOR_TABS.map((tab) => (
        <button
          key={tab}
          type="button"
          role="tab"
          id={`programme-tab-${tab}`}
          aria-selected={tab === current}
          aria-controls={`programme-panel-${tab}`}
          className={tab === current ? styles.current : styles.tab}
          onClick={() => onChange(tab)}
        >
          {t(`programmes.tabs.${tab}`)}
        </button>
      ))}
    </div>
  );
}
