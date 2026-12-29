import { AUDIT_PATH } from '../../features/audit-log';
import { sectionPath } from './admin-menu';

/**
 * The panels inside the Settings section.
 *
 * It lives beside `menuFor` rather than in either feature, and that is the whole reason the file
 * exists: the hub has to link to each panel and each panel links back to the hub, so a list kept
 * in one of them would make the two features import each other. Navigation belongs with
 * navigation.
 *
 * One panel today. The prototype's own hub has nine (`tourpass-admin.html` lists them as *"'form'
 * …, 'look', 'ws', 'pl', 'team', 'agset', 'rules', 'wa', 'audit'"*), and each arrives with the
 * story that builds it — a link to a page nobody has written would promise the business something
 * the back office cannot do.
 */
export interface SettingsPanel {
  /** The key its title and its one-line description are written under. */
  key: string;
  path: string;
}

export const SETTINGS_PATH = sectionPath('settings');

export const SETTINGS_PANELS: readonly SettingsPanel[] = [{ key: 'audit', path: AUDIT_PATH }];
