# How we work: SDLC, Jira and testing

How TourPass is planned, built, tested and released. The rules are general enough to reuse in other projects; TourPass values are given as examples. The backlog itself is in [backlog/BACKLOG.md](backlog/BACKLOG.md) and in Jira project `TP`.

---

## 1. Method
**Scrum in two-week sprints.** Each sprint ends with working software on staging, not with finished layers.

| Event | When | Output |
|---|---|---|
| Backlog refinement | Mid-sprint, 1 hour | Next sprint's stories meet the Definition of Ready |
| Sprint planning | Day 1 | Sprint goal and committed stories |
| Daily stand-up | Every day, 15 minutes | Blockers raised |
| Sprint review | Last day | Demo on staging to the product owner |
| Retrospective | Last day | One or two changes to how we work |

**Roles:** product owner (priorities and acceptance), developers (build, test, review), QA (staging checks; can be a developer who did not build the story).

---

## 2. Jira hierarchy

| Level | Use it for | Rule | TourPass example |
|---|---|---|---|
| **Initiative** | A business goal across releases | Jira Free has no level above Epic, so use the label `initiative-<goal>` on the epics | `initiative-launch-egypt` |
| **Version** (Release) | One release | Same name as the git tag (SemVer). Every story, task and bug has a fix version | `v1.0.0` MVP launch |
| **Epic** | A vertical slice that ends in a working flow | Never a layer ("Backend", "Admin"). Done when every child is Done and the flow passes QA on staging | "Booking and deposit payment" |
| **Story** | One use case, from the user's side | Summary `UC-<id> <use case>`; user-story sentence; 2–5 acceptance criteria; labels `mvp`, `uc-<id>`; components | `UC-B01 Book a trip` |
| **Task** | Technical work no user sees | A "Done when" line instead of acceptance criteria; label `tech` | "Seat locking with a concurrency test" |
| **Bug** | A defect | Linked to the story or task it breaks; fix version = the release it blocks; template in §6 | — |
| **Sub-task** | One step of a story | Standard set below; only the steps that apply | `UC-B01 · QA on staging` |

**Story format**
```
As a <actor>, I want to <goal>, so that <benefit>.

Acceptance criteria
- Given <context>, when <action>, then <result>.
```

**Standard sub-tasks** (a story gets only the ones that apply):

| Order | Sub-task | Where the work lands |
|---|---|---|
| 1 | Domain rule and unit tests | `modules/<module>/domain/` |
| 2 | Module command or query | `modules/<module>/application/` |
| 3 | Portal endpoint, DTO and OpenAPI contract | `portals/<portal>/<feature>/` |
| 4 | Frontend feature page and components | `frontend/apps/<portal>/src/features/<feature>/` |
| 4b | Job handler and schedule (scheduled stories) | `modules/<module>/jobs/` |
| 5 | Automated test (integration or e2e) named with the issue key | `test/` or `tests/e2e/` |
| 6 | QA on staging | Staging, against the acceptance criteria |

**Components** are the portals (`website`, `client-dashboard`, `agent-dashboard`, `admin-dashboard`, `webhooks`), the domain modules (`booking`, `payments` …) and `platform`, `infra`, `docs`. Filter a board by component to see one dashboard or one module.

---

## 3. Versions and releases
| Version | Scope |
|---|---|
| `v1.0.0` | MVP: website booking with Paymob, client sign-in and trips, admin operations |
| `v1.1.0` | Client dashboard |
| `v1.2.0` | Agent dashboard |
| `v1.3.0` | AI features |
| `v1.4.0` | WhatsApp and marketing |
| `v1.5.0` | Loyalty and insights |

- Every use case is a story from the start, in its own version, with its user-story sentence and acceptance criteria. **Sub-tasks are written when that version is refined**, so a later version's stories carry none (`docs/DECISIONS.md` D32).
- A release is cut when every issue in its fix version is Done. release-please opens the release PR, the tag (`v1.0.0`) deploys to production, and the Jira version is marked Released on the same day.
- **A release depends on one repository setting, and it is not in this repository:** *Settings → Actions → General → Allow GitHub Actions to create and approve pull requests*. With it off, release-please does everything except the last step — it builds the release branch and the release commit and pushes them, then fails with `GitHub Actions is not permitted to create or approve pull requests`, so the branch sits on the remote with no pull request in front of it. A personal access token would also do it, and is deliberately not used: secrets live only in server environment variables.
- **Merging a release pull request by hand does not finish a release.** Creating the tag is release-please's own last step, so a hand-merge leaves `CHANGELOG.md` and `.release-please-manifest.json` claiming a version that was never tagged — and therefore never deployed, because `deploy.yml` fires on a `v*` tag. That is what happened to `v1.0.0` on 2026-12-17. `infra/scripts/check-release-tag.sh` now runs on every push to `main` and fails when the released version carries no tag of its own, or when its tag names a commit this branch has never seen (`TP-456`).
- A hotfix is a patch version (`v1.0.1`) with its own fix version.

---

## 4. Workflow
```
To Do → In Progress → In Review → QA → Done
```

| Status | Means | Who moves it |
|---|---|---|
| To Do | Ready and planned for the sprint | Product owner / team |
| In Progress | Someone is building it; the branch exists | Developer |
| In Review | Pull request open, CI green | Developer |
| QA | Merged and deployed to staging; checked against the acceptance criteria | QA |
| Done | Meets the Definition of Done | QA |

Work-in-progress limit: one story per developer in progress at a time.

---

## 5. Definition of Ready and Definition of Done

**Ready** (before a story enters a sprint):
- [ ] User-story sentence and 2–5 acceptance criteria written and agreed.
- [ ] Linked to its epic, fix version and components.
- [ ] Sub-tasks created; dependencies on other stories noted.
- [ ] Designs or prototype screens referenced (`design/`), and any open question answered.
- [ ] Small enough to finish in one sprint.

**Done** (before a story moves to Done):
- [ ] Every acceptance criterion passes on staging.
- [ ] Domain rules have unit tests; the flow has an integration or e2e test named with the issue key.
- [ ] Code reviewed and merged; CI green, including module boundaries and contract check.
- [ ] Works in English and Arabic, and at 390px with no horizontal scroll.
- [ ] No new error in Sentry from the staging check.
- [ ] Docs updated where behaviour changed (diagrams source, INFRASTRUCTURE.md, SRS).
- [ ] QA sub-task closed by someone other than the author.
- [ ] **Shown running.** The stack is started and the result is demonstrated: the screens the work
      feeds, opened on real data at a named URL. Work with no screen is shown another way — a real
      request against the API, a Postman run, a log line, a job that fired — and the task that will
      give it a screen is named. Green tests are evidence, not a demonstration.

---

## 6. Testing

| Level | What | Tool | Named with the key |
|---|---|---|---|
| Unit | Domain rules (pricing, cancellation, seats, permissions) | Vitest | `it('TP-123 refunds 100% more than 24h before start', …)` |
| Golden | Prices must match the prototype | Vitest + `test/golden/prototype-quotes.json` | per rule |
| Daylight saving | Rules measured in hours (cut-off, hold, reminders, free cancellation) hold across both Egyptian DST transitions | Vitest, with the clock set to each transition (D12) | per rule |
| Integration | The real app on a real port against a real Postgres (sign-in, seat lock, webhooks, refunds) | Vitest, `pnpm test:int`, against the database `backend-ci.yml` already migrates — **not Testcontainers**, which `TP-319` decided against because CI and `docker compose` each already provide one (`D29`) | `customer-sign-in.int-spec.ts` → `it('… (TP-319)')` |
| End-to-end | Real user flows, EN desktop and AR phone | Playwright | `test('TP-123 books a trip and pays the deposit', …)` |
| QA | Acceptance criteria on staging | Manual, by the QA sub-task | the sub-task itself |
| Load | Booking flow at peak-season load | k6 (release `v1.0.0`) | task in epic E14 |

**Acceptance criteria become tests:** each "Given / when / then" line maps to at least one automated test, unless the QA sub-task notes why it is manual.

**Bugs**
```
Summary:      <what is wrong>, in <where>
Steps:        1. … 2. …
Expected:     …
Actual:       …
Environment:  staging | production, browser, language
Severity:     blocker | critical | major | minor
Links:        is caused by / blocks <story key>
```
- A bug found while a story is in QA goes back to that story (status In Progress) instead of becoming a separate issue, unless it is outside the story's scope.
- Every fixed bug gets an automated test with its key, so it cannot return.

---

## 7. Git and Jira

| Item | Format | Example |
|---|---|---|
| Branch | `feat/<KEY>-<topic>`, `fix/<KEY>-<topic>`, `chore/<KEY>-<topic>` | `feat/TP-123-cancel-booking` |
| Commit | Conventional Commits, scope = portal or module. **`feat` and `fix` end with the issue key**; `docs`, `chore`, `ci`, `test` and the rest do not need one | `feat(booking): cancel a booking by policy (TP-123)` |
| Pull request title | Same as the main commit | `feat(booking): cancel a booking by policy (TP-123)` |
| Release | Tag = Jira version | `v1.0.0` |

With the **GitHub for Jira** app installed (free), branches, commits, pull requests and deployments appear on the issue automatically. Never merge to `main` without review and green CI.

**Enforced, not just written down (`TP-87`, `D42`).** The `commit-msg` hook checks the message as
it is written, and `commit-lint.yml` checks every commit on a pull request — the hook runs only
where somebody ran `pnpm install` at the repository root, and `--no-verify` skips it.

Why only `feat` and `fix` need the key: they are the types that come from a Jira issue, and the
types release-please reads to choose the next version. Requiring one everywhere would have
rejected thirteen of this repository's first thirty commits, all of them housekeeping with no
issue behind them. `(D38)` is accepted alongside `(TP-123)`, because a decision can produce code
before anyone writes the issue for it.

---

## 8. Environments

| Environment | Deployed from | Data | Payments |
|---|---|---|---|
| local | your branch | seed from `seed/*.json` | Paymob test mode or fake gateway |
| staging | every merge to `main` | seed + test data, never real personal data | Paymob test mode |
| production | release tag | real | Paymob live |

---

## 9. Estimation
Story points on the Fibonacci scale (1, 2, 3, 5, 8). A story above 8 is split before it enters a sprint. Velocity is measured after three sprints; until then, plan by count of stories.

---

## 10. Keeping the backlog in sync
- Jira is the source of truth once the backlog is created.
- The initial backlog is generated from `docs/backlog/source.mjs` (which reuses the use cases in `docs/diagrams/tools/model.mjs`) by `node docs/backlog/build.mjs`. That command writes `backlog.json` (what is pushed to Jira) and `BACKLOG.md`.
- When a later version is refined, add its stories' sub-task layers in `source.mjs`, rebuild, and push only the new items.
