/**
 * The commit message rules, enforced by the `commit-msg` hook and by CI.
 *
 * Conventional Commits, because release-please reads them: `feat` and `fix` decide the next
 * version number and write the changelog. A message that does not parse is a release that is
 * numbered wrong, which is only noticed after it is tagged.
 *
 * `docs/SDLC.md` §7 is the human version of this file.
 */

/**
 * Types that correspond to a Jira issue, and so must name one.
 *
 * Not every type: thirteen of this repository's first thirty commits are `docs` or `chore`
 * housekeeping with no issue behind them, and a rule that rejects the project's own history is
 * a rule people learn to bypass with `--no-verify`.
 */
const TYPES_NEEDING_A_REFERENCE = ['feat', 'fix'];

/**
 * `(TP-123)` is a Jira issue. `(D38)` is an entry in `docs/DECISIONS.md`, and is accepted
 * because a decision can produce code before anyone writes the issue for it — which is exactly
 * what happened with `feat(customers): a customer gets a password, at the end of booking (D38)`.
 */
const REFERENCE = /\((TP-\d+|D\d+)\)$/;

/** @type {import('@commitlint/types').UserConfig} */
module.exports = {
  extends: ['@commitlint/config-conventional'],

  // release-please's own release commits are machine-written and carry no issue.
  ignores: [(message) => /^chore\(main\): release /.test(message)],

  rules: {
    // Long enough for a sentence that says what changed and why.
    'header-max-length': [2, 'always', 100],
    'body-max-line-length': [2, 'always', 100],
    'scope-case': [2, 'always', 'kebab-case'],
  },

  plugins: [
    {
      rules: {
        'issue-key-at-the-end': ({ type, subject }) => {
          if (!type || !TYPES_NEEDING_A_REFERENCE.includes(type)) return [true];
          if (subject && REFERENCE.test(subject)) return [true];
          return [
            false,
            `a ${type} commit ends with the issue it belongs to: "(TP-123)", or "(D12)" for a ` +
              'decision that has no issue yet. See docs/SDLC.md §7.',
          ];
        },
      },
    },
  ],
};

module.exports.rules['issue-key-at-the-end'] = [2, 'always'];
