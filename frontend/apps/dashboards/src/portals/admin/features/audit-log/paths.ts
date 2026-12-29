/**
 * The activity log's address, and why it is under settings.
 *
 * The permission is **`settings.audit`**, not an invented `audit` section (`TP-461`): the
 * prototype puts the log in the Settings hub, and `tourpass-admin.html` lists the hub's own
 * sections as *"'form' …, 'look', 'ws', 'pl', 'team', 'agset', 'rules', 'wa', 'audit'"*. So the
 * section the menu draws is `settings`, `menuFor` builds that entry as `/settings`, and this
 * page is a panel underneath it — exactly where somebody following the menu arrives.
 *
 * Putting it at the top level instead would have left the menu's Settings row pointing at a page
 * nothing answers, which is the defect `TP-72` found and fixed one section over.
 *
 * **`audit-log`, not `audit`**, on both sides and in the route: it is the name
 * `docs/structure/structure.txt` has always given this feature, the name of the table it reads,
 * and the thing itself — the log. `modules/audit` is the module that owns it, the same way
 * `TP-72`'s resources are `/staff` and `/roles` inside the `team` section.
 */

/** The activity log itself. */
export const AUDIT_PATH = '/settings/audit-log';
