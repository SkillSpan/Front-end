# Plan: US-REL-05 — Release Quality Gates & Regression Testing (frontend part)

**Story:** US-REL-05 (Sprint 6)  
**Source:** [docs/sprint-6.md](./sprint-6.md) §19 and the release checklist in §22  
**Contract source:** None needed. This story is about the repository's own checks, not new endpoints. `docs/docs.json` (local, gitignored) was used only for the error-envelope note in §4.  
**Scope:** Frontend only. CI configuration, branch protection, API documentation, algorithm vectors, and the TC-01 to TC-24 regression run belong to DevOps, Backend, Data Science, and QA (§10).  
**Status:** Partly implemented (24 Dec 2026). The safe parts are done: see §13. Risky and approval-gated parts are left for last. No application code in this document. Counts come from commands run on the working tree on 24 Dec 2026, **while US-REL-03 Phases A–C are being applied** (several files under `src/` are modified and uncommitted). Re-run the commands in §2.2 before acting on a number.

The sprint gives the frontend two tasks:

1. Add tests for new Sprint 5 and Sprint 6 pages.
2. Keep the frontend suite green.

The business rules add a third, indirect task. BR-02 says lint, format, dependency checks, and tests run in CI **before merge**. A gate only blocks a merge if it can pass, so the frontend must first be able to pass it. Today it cannot (lint fails, §2.2).

---

## 1. Goal and acceptance criteria

### Goal

When a developer opens a pull request against this repository, one set of commands (`lint`, `test`, `build`, dependency check) runs and passes on a clean checkout, so DevOps can make it the merge gate. The Sprint 6 screens have tests for their acceptance criteria, and QA has a map from each SRS test case to the screen and test that cover it.

### Acceptance criteria (frontend ownership)

| ID | Criterion | Frontend responsibility |
| --- | --- | --- |
| AC-01 | CI gates run on every merge | Make the commands pass and give DevOps one entry point (§7 Phases A, B). DevOps owns the workflow file and branch protection. |
| AC-02 | API documentation and contract tests exist for all public APIs | Backend. FE keeps its own response-shape tests (`CompanyApiContract`, `talentPrivacyApi`, `recommendationsApi`) and adds them for the Sprint 6 routes that lack one (§2.3). |
| AC-03 | Error and status formats are consistent across APIs | Backend. FE reads one error shape in `api.js` (`apiError`, US-REL-01) and reports any screen that parses errors itself (§2.4). |
| AC-04 | All algorithm and fairness test vectors pass | Data Science. No frontend task. |
| AC-05 | TC-01 to TC-24 pass on the release candidate or have a waiver | QA runs them. FE provides the TC → screen → test map (§5) and fixes defects. |
| AC-06 | No open critical or high release-blocking defect | FE fixes the defects QA files against it. FE also clears the high-severity dependency findings it owns (§2.2). |
| AC-07 | Traceability matrices have acceptance evidence for each Must requirement | Team. Each FE plan's "Definition of done" feeds it. |

Business rules with a frontend side: BR-01 (the levels "static verification", "unit", and "contract" for FE code), BR-02, BR-04, BR-07 and BR-08 (screen behaviour, covered by the REC and COMP plans), BR-11, BR-12.

---

## 2. What already exists

Inspected: `package.json`, `package-lock.json`, `eslint.config.js`, `vitest.config.js`, `vite.config.js`, `vercel.json`, `.gitignore`, the repository root (no `.github/` folder), all 84 test files by name and a sample by content, `src/App.jsx` routing, and the results of `npm run lint`, `npm test`, `npm audit`, and a scripted "which source file is named in a test" scan.

### 2.1 Ready (keep, do not rebuild)

| Piece | What it does today |
| --- | --- |
| Test runner | Vitest 2 with jsdom, Testing Library, and `src/test/setup.js`. `npm test` runs `vitest run`. |
| Test suite | **84 files, 546 tests passing, 3 skipped, 0 failing** (24 Dec 2026, full run). |
| Sprint 6 coverage by name | Each Sprint 6 story has test files: COMP-08 (`PrivacyVisibilitySection`, `ContactPreferencesSection`, `TalentInvitationsView`, `TalentInvitationPage`, `talentPrivacyApi`), REC-02 / REC-03 (`RecommendationsView`, `RecommendationsFeedbackView`, `recommendationsApi`, `recommendationFeedback`), COMP-05 (`TalentSearch`, `TalentBroadcast`), COMP-06 (`TalentCompareLive`, `TalentEvidence`), COMP-07 (`TalentLists`), REL-01 (`securityHardening`, `loginLockout`, `evidenceLinks`). Whether each file tests every acceptance criterion of its story was **not** audited here. |
| Response-shape tests | `CompanyApiContract.test.js` mocks `api.js` with payloads copied from the backend guide. Several `*Api.test.js` files do the same for learner routes. |
| Lint, build | `npm run lint` (`eslint .`, flat config, React hooks rules) and `npm run build` (Vite). Build passed on 24 Dec 2026. |
| Node version | `engines.node` is `22.x`. (This machine runs Node 24, so CI should pin 22.) |
| Lockfile | `package-lock.json` is committed, so `npm ci` is repeatable. |
| Secrets in repo | `.env`, `docs/docs.json`, and `vitest-*.json` are ignored (US-REL-01). |

### 2.2 Gaps against the quality-gate rules

| # | Gap | Evidence | Why it matters |
| --- | --- | --- | --- |
| 1 | **Lint fails.** `npm run lint`: **48 errors and 14 warnings.** 31 `no-unused-vars`, 13 `react-hooks/set-state-in-effect`, 3 `no-irregular-whitespace` (all in `SkillMatrix.jsx`, lines 851–853), 1 `react-hooks/immutability` (`Login.jsx`, `setGoogleError` used before it is declared). Warnings: 12 `exhaustive-deps`, 2 unused `eslint-disable` directives. | `eslint . -f json`, grouped by rule. | A lint gate would block every merge from day one. US-REL-01 said the errors predate it. The earlier "3 errors" figure in the REL-01 plan was wrong and is corrected there. |
| 2 | **No CI.** No `.github/` folder, no workflow, no hook. | Repository root. | AC-01 is not started. The repository is on GitHub, so GitHub Actions is the likely host, but that is DevOps' decision (Q1). |
| 3 | **No formatter.** No Prettier or equivalent, no format script. | `package.json`. | BR-02 lists "formatting". Adding a formatter is a new dev dependency and would rewrite many files (Q2). |
| 4 | **No one-command check.** `lint`, `test`, and `build` are separate scripts. | `package.json`. | DevOps and developers need one command that matches the gate. |
| 5 | **Dependency findings.** `npm audit` (24 Dec 2026): 22 findings (4 critical, 9 high, 9 moderate) over the full tree. **Runtime only (`--omit=dev`): 4 findings, 3 high.** `axios` (high, direct), `follow-redirects` (high, brought in by axios), `react-router` (high) and `react-router-dom` (moderate), both fixable inside the current `^7` range. | `npm audit --json`, `npm audit --omit=dev --json`. | BR-02 and US-REL-01 AC-03 both name dependency checks. The 4 critical findings are in dev tooling only (`vitest`, `vite`, `tinypool`, `cross-spawn`), which never reaches the browser bundle. |
| 6 | **`axios` is unused.** It is a runtime dependency, but nothing in `src/` imports it (`api.js` uses `fetch`). The project rule says "no axios". | `grep` over `src/`. | Removing it clears 2 of the 3 high runtime findings and shrinks the install. |
| 7 | **React Router advisories.** The two `react-router` titles are about server-side rendering and a vendored `turbo-stream` deserializer. This app is a client-side SPA (`BrowserRouter`), so it is probably not exploitable. | Advisory titles from `npm audit`. | Still fix by updating, because a patched version exists in range. "Probably not exploitable" is a judgment for DevOps / security, not something to rely on. |
| 8 | **Dev-tool criticals need a major upgrade.** `npm audit` offers `vitest@5` and `jsdom@31` as the fix (semver-major). | `fixAvailable` in the audit output. | A test-runner upgrade can break many tests. Decide separately (Q3). |
| 9 | **No coverage measurement.** No coverage provider in `package.json`, no `coverage` key in `vitest.config.js`. | Config files. | There is no number to report to the release evidence. Adding `@vitest/coverage-v8` is a new dependency (Q4). Until then, use the inventory in §2.3. |
| 10 | **Stray file at the root.** `Gemini_Generated_Image_…-removebg-preview.png`. | `ls`. | Not a gate issue. Mention to the team for repo hygiene. |

### 2.3 Test inventory for Sprint 5 and Sprint 6 pages

**Sprint 5 pages are not in this repository.** Sprint 5 is project submission, evaluation, disputes, and the digital professional record. A search of the routes, `navRoutes.js`, and `src/` for submission, milestone, deliverable, dispute, evaluation, and record screens found only: the evidence screens (`/record` renders `EvidenceStatusPage`), the company application-review screens, and the learner apply / withdraw flow in `ProjectDetailsView`. No screen for milestone submissions, version history, extensions, rubric evaluations, or disputes exists here. Either they are not built in this frontend yet, or they live elsewhere. The team must say which (Q5). This plan does not invent tests for screens that do not exist.

**Source files no test names** (scripted scan: a file counts as covered if its name appears in any test file, so indirect coverage through a parent screen is not seen). The largest, with their story or flow:

| File (lines) | Flow it carries | Related SRS case | Note |
| --- | --- | --- | --- |
| `learner/ProjectDetailsView.jsx` (1469) | Project details, apply form, withdraw, recommendation feedback | TC-10 (duplicate application), TC-08 | The only learner path for applying. `ProjectsView` has a test. This one does not. |
| `learner/TalentDiscoveryView.jsx` (1059) | `/talent` | none | The COMP-08 plan calls it a company-style prototype. Decide whether it is dead (Q6). Do not test it before that. |
| `learner/AssistantPanel.jsx` (1021), `learner/MentorView.jsx` (994) | Assistant, mentor | TC-14 (explanation) is on recommendations, not here | `AssistantView` has a test. Check how much these two add. |
| `careerroles/CareerRoles.jsx` (775), `dashboard/DashboardView.jsx` (673) | Older role and dashboard views | none | Several `dashboard/*View` files have routed `learner/*View` twins. Check what is live before testing. |
| `auth/RegisterWizard.jsx`, `RegisterStep1–3`, `VerifyCode`, `ResetPassword`, `ForgotPassword`, `RoleChoice` | Learner registration and password recovery | TC-01 | `OtpVerification`, `ResetPasswordFlow`, `EmailVerification`, and the company registration flow have tests. The learner registration wizard as a whole does not. |
| `assessment/SkillAssessment.jsx`, `AssessmentWizard.jsx`, `SkillAssessmentCompletion.jsx`, … | Baseline assessment | TC-03 to TC-07 are backend, TC-23 is career journey | `assessmentFlow.test.js` and two others exist for the flow's logic. The screens are not rendered in tests. |
| `company/CompanyWizard.jsx`, `CompanyStep1–5`, `CompanyForgotPassword.jsx` | Company onboarding | TC-19 (backend) | `CompanyRegisterFlow.test.jsx` covers the flow. Per-step files show as unnamed. |
| `company/dashboard/TasksCard`, `ProjectsByState`, `ApplicationFunnel`, `NotificationsCard` | Company dashboard cards | none | Rendered through `CompanyDashboard.test.jsx`. Likely covered indirectly. |

Route guards (`RequireAuth`, `RequireCompanyAuth` in `App.jsx`) have no test of their own. They are UX gates (US-REL-01 §2.2), so the backend denial is what counts, but a regression in them would send users to the wrong screen.

### 2.4 Error and status handling (BR-04, AC-03)

- `api.js` builds one error object for every request (`status`, `message`, `errors`, `code`, `details`, and, since US-REL-01, `requestId`, `retryAfter`, `originRejected`).
- No screen shows `requestId`. BR-04 says errors carry a request ID so that support can trace a report. If the team wants users to be able to quote it, the generic error states would show a small "Reference: …" line (Q7). This also helps US-REL-06 (support readiness).
- Screens that read `err.errors` or `err.code` directly are many. Whether any parse a raw `response` instead of using the `api.js` error was not checked. QA's TC runs will show it.

---

## 3. Stack and architecture constraints

- React 19, Vite 8, Vitest 2, Testing Library, ESLint 10 flat config.
- **No new npm package without the user's explicit permission.** A formatter (Q2), a coverage provider (Q4), and an accessibility checker (US-REL-03 Q3) each need an answer first. Removing `axios` and updating `react-router-dom` within its range change `package.json` and the lockfile, so they also need approval (Q3).
- Tests mock `src/api.js` (`vi.mock('../../../api', …)`) or stub `fetch`. They never call the real backend. They do not use `localStorage` or cookies without clearing them.
- Do not weaken a test to make it pass. Do not skip a test to turn a gate green. If a test is wrong, fix it and say why.
- Do not "fix" lint by adding `eslint-disable` lines or turning rules off, except where a rule is a documented false positive. Record each such case.
- Behaviour must not change when fixing lint. The `set-state-in-effect` errors point at real code that runs today. Each fix needs its screen's test, or a new one, before and after.

---

## 4. API contracts

None new. Two existing contracts matter:

| Item | Source | Use |
| --- | --- | --- |
| Error envelope | Docs: `ErrorResponse { success, message, code, request_id, details }`, `ValidationErrorResponse { message, errors }` | `api.js` already reads it. The tests in `securityHardening.test.js` pin the mapping. |
| Page-size limits and job references (REL-02 AC-02 / AC-03) | Backend | FE lists send `per_page`. No FE change unless the backend lowers a maximum. Check once the backend publishes it. |

---

## 5. SRS test cases: where the frontend shows up

QA runs TC-01 to TC-24. The table lists only the cases a person can see or do in this frontend, and whether a test file exists for the screen. "Exists" means a file named for that screen exists. It does **not** mean the case is fully covered.

| TC | Scenario | FE screen | FE test | Gap |
| --- | --- | --- | --- | --- |
| TC-01 | Verified registration | Learner register wizard, OTP, profile setup | `OtpVerification`, `EmailVerification`, `ResetPasswordFlow` exist. No wizard test. | Add an end-to-end render of the wizard with mocked API (Phase C). |
| TC-02 | Unauthorized role access | All routes | Guard tests: none | QA via API. FE adds a small guard test (Phase C). |
| TC-08 | No eligible projects | `ProjectsView`, recommendations | `ProjectsView`, `RecommendationsView` exist | Check the empty state is asserted. |
| TC-10 | Duplicate application | `ProjectDetailsView` apply | **None** | Add (Phase C, first). |
| TC-13 | Consent-aware talent search | `TalentSearch`, privacy section | `TalentSearch`, `PrivacyVisibilitySection` exist | Check "visibility off" is asserted. |
| TC-14 | Recommendation explanation | `RecommendationsView` | exists | Check factors are asserted. |
| TC-17 | Arabic interface | All | `uiText`, settings tests | US-REL-03. |
| TC-19 | Org verification restriction | Pending approval, company gates | `CompanyDashboard`, `CompanyLayout` exist | Backend-driven. |
| TC-20 | Failed login protection | `Login`, `CompanyLogin` | `loginLockout` | Done in US-REL-01. |
| TC-23 | Career journey next action | `CareerJourneyView` | exists | Check Next Best Action is asserted. |
| TC-24 | Comparison privacy | `TalentCompare` | `TalentCompareLive` exists | Check no hidden field leaks. |
| TC-03 to TC-07, TC-09, TC-12, TC-15, TC-16, TC-18 | Algorithms, operations | Backend / Data / DevOps | n/a | FE shows the result or an unavailable state only. |
| TC-11, TC-21, TC-22 | Submissions and evaluation (Sprint 5) | **No screen found** | n/a | Q5. |

---

## 6. Files

### Create

| File | Purpose |
| --- | --- |
| `src/components/learner/__tests__/ProjectDetailsView.test.jsx` | Apply flow: form, confirm, duplicate-application error, withdraw, loading and error states (TC-10). |
| `src/components/auth/__tests__/RegisterWizard.test.jsx` | Steps navigate, validation errors keep the input, a successful sign-up lands on the next screen (TC-01). |
| `src/__tests__/routeGuards.test.jsx` | `RequireAuth` and `RequireCompanyAuth` redirect as designed. |
| Tests for whatever the §2.3 audit and the Phase C review find missing | Only for screens that exist and are live. |
| `docs/qa-map-US-REL-05.md` (optional) | The §5 table kept in sync for QA, if the team wants it outside this plan. |

### Modify

| File | Change |
| --- | --- |
| Files with lint errors (§2.2 item 1) | Fix each without changing behaviour. See Phase A. |
| `package.json` | Add `"check": "npm run lint && npm test && npm run build"` (no new package). After approval: remove `axios`, update `react-router-dom`, possibly add a formatter and a coverage provider. |
| `package-lock.json` | Follows the `package.json` changes. |
| `.github/workflows/*` | **DevOps writes it.** FE only supplies the commands and Node version (§7 Phase B). |

### Do not treat as the US-REL-05 solution

| Item | Note |
| --- | --- |
| Turning rules off or adding `eslint-disable` lines | That hides the failure. |
| Skipping failing tests | Same. |
| Writing tests for screens that are not live or not built | Q5, Q6. |
| A coverage percentage target | Nobody has set one. Report the number once it can be measured. |
| Algorithm vectors, fairness tests, API docs | Data Science and Backend. |
| Admin screens | Laravel admin panel. |

---

## 7. Implementation tasks (ordered)

### Phase A — Make the existing gates pass

1. Re-run `npm run lint` and save the list. Pick the order below.
2. `no-irregular-whitespace` (3, `SkillMatrix.jsx` 851–853): replace the invisible characters with normal spaces or an escape, in the strings and nowhere else. Check the Arabic text is unchanged.
3. `react-hooks/immutability` (1, `Login.jsx`): `handleGoogleCredential` calls `setGoogleError`, which `useGoogleSignIn` returns later in the same component. Reorder so the setter exists first (for example hold the error in the component and pass it down). Keep the Google flow working.
4. `no-unused-vars` (31): remove each unused import, variable, or argument. If an unused value looks like a bug (a handler that was never wired), stop and ask. Do not delete logic to silence the rule.
5. `set-state-in-effect` (13): for each, decide with the screen's author whether the state is derived (compute it during render), initial (use a lazy initializer), or a real effect. These change behaviour if done carelessly. Write or extend a test for the screen first. Files: `OtpVerification`, `useGoogleSignIn`, `CareerRoles`, `CompanyForgotPassword`, `ProjectForm`, `SkillMatrix`, and the learner views listed in the lint output.
6. Warnings (14): decide the policy (Q8). At minimum remove the 2 stale `eslint-disable` directives. Fix `exhaustive-deps` warnings only where the fix is obvious. A wrong dependency array causes loops.
7. Exit check: `npm run lint` reports 0 errors. `npm test` and `npm run build` still pass.

### Phase B — One command and the dependency check

8. Add `npm run check` (lint, test, build). No new package.
9. Hand DevOps the CI recipe: Node 22, `npm ci`, `npm run lint`, `npm test`, `npm run build`, `npm audit --omit=dev --audit-level=high`. Branch protection and the workflow file are theirs.
10. After approval (Q3): remove `axios`, update `react-router-dom` / `react-router` to the patched version in range, re-run the full suite and the build, and re-run `npm audit --omit=dev`. Target: 0 high at runtime.
11. Record the dev-tool findings as accepted or scheduled (Q3). Do not run `npm audit fix --force`.
12. After approval (Q2, Q4): add a formatter and a coverage provider. If a formatter is added, apply it in **one separate commit** with no logic changes, so reviews stay readable.

### Phase C — Tests for the Sprint 6 pages

13. Audit each Sprint 6 test file against its story's acceptance criteria (the plans `plan-US-COMP-05` to `-08` and `plan-US-REC-02`, `-03` have the criteria). List any criterion with no assertion.
14. Add the tests from §6, in this order: `ProjectDetailsView` apply and duplicate application (TC-10), route guards, `RegisterWizard` (TC-01).
15. Add the missing assertions found in step 13 (empty states, consent exclusions, explanation factors, comparison privacy).
16. Decide with the team about the files in §2.3 that may be dead (`TalentDiscoveryView`, `dashboard/*View`). Remove dead code in a separate reviewed change, not inside a test commit.
17. Keep each new test independent: no shared state, cookies and `localStorage` cleared, timers restored.

### Phase D — Hand-off to QA and release evidence

18. Keep §5 up to date and give it to QA with the build number.
19. For each defect QA files against the frontend, add a regression test with the fix.
20. Attach to the release evidence: the `npm run check` output, the audit output, and the test count. Add coverage if Q4 is approved.
21. Re-run everything on the release-candidate commit, not on a developer branch.

---

## 8. High-level flow

```mermaid
flowchart TD
  A[Phase A: lint to zero errors] --> B[Phase B: npm run check and dependency fixes]
  B --> CI[DevOps: CI workflow and branch protection]
  C[Phase C: tests for Sprint 6 pages] --> D[Phase D: QA map and release evidence]
  CI --> D
  Q3{{Q3: approve dependency changes}} --> B
  Q5{{Q5: Sprint 5 screens}} --> C
  D --> QA[QA: TC-01 to TC-24 on the release candidate]
```

---

## 9. Routing map (affected)

No route changes. Tests render these through their own routers:

| Route | Guard | Test added |
| --- | --- | --- |
| `/projects` (details and apply) | `RequireAuth` | `ProjectDetailsView.test.jsx` |
| `/register/*` | public | `RegisterWizard.test.jsx` |
| Guarded routes | `RequireAuth`, `RequireCompanyAuth` | `routeGuards.test.jsx` |

---

## 10. Dependencies, open questions, and out of scope

### Depends on

- US-REL-01 and US-REL-03 changes landing first, because they touch many of the same files and will change the lint numbers.
- DevOps for the CI workflow, branch protection, and secret scanning.
- QA for TC-01 to TC-24 and defect triage.
- The user's approval for any `package.json` change.

### Open questions

| # | Question | Why it matters |
| --- | --- | --- |
| Q1 | Where does CI run (GitHub Actions or another host), and who writes the workflow? | AC-01. FE supplies commands only. |
| Q2 | May we add a formatter (for example Prettier)? If yes, which style, and is a one-time reformat commit acceptable? | BR-02 lists formatting. It is a new dev dependency and a large diff. |
| Q3 | May we (a) remove unused `axios`, (b) update `react-router-dom` inside `^7`, and (c) plan the `vitest` 5 / `jsdom` 31 major upgrade or accept the dev-only findings for this release? | Clears the high runtime findings. The upgrade could break tests, so it needs its own decision. |
| Q4 | May we add a coverage provider (`@vitest/coverage-v8`)? Is there a target number? | Without it, no coverage figure exists for the release evidence. |
| Q5 | Where are the Sprint 5 screens (milestone submissions, version history, extensions, rubric evaluation, disputes, professional record)? Not built in this frontend, built elsewhere, or out of this release? | TC-11, TC-12, TC-21, TC-22 have no screen here to test. |
| Q6 | Are `TalentDiscoveryView` (`/talent`) and the older `dashboard/*View` files live? | Avoids writing tests for dead code. |
| Q7 | Should generic error states show the API's `request_id` as a support reference? | BR-04 and support readiness (US-REL-06). Needs a copy and design decision. |
| Q8 | Lint policy for warnings: must they reach zero, or only errors? | Decides how far Phase A goes. |

### Out of scope

- CI workflow files and branch protection (DevOps).
- API documentation and backend contract tests (Backend).
- Algorithm, fairness, and reproducibility vectors (Data Science).
- Running TC-01 to TC-24 (QA).
- Admin screens (Laravel admin panel).
- New features.

---

## 11. Definition of done (frontend)

- [ ] `npm run lint` reports 0 errors.
- [ ] `npm test` passes with no skipped test added by this story.
- [ ] `npm run build` passes.
- [ ] `npm run check` exists and runs the three.
- [ ] `npm audit --omit=dev` shows no high or critical finding, or each remaining one is accepted in writing (after Q3).
- [ ] Each Sprint 6 story's acceptance criteria have a test assertion, or the gap is listed with a reason.
- [ ] The apply / duplicate-application flow, the learner registration wizard, and the route guards have tests.
- [ ] §5 is given to QA and matches the release candidate.
- [ ] No lint rule is disabled and no test is skipped to pass a gate.
- [ ] No new npm dependency without approval.
- [ ] The release evidence holds the command outputs from the release-candidate commit.

---

## 12. Confirmation result

Commands run on 24 Dec 2026 on the working tree (with US-REL-03 Phases A–C in progress):

1. `npm test` — **84 files, 546 passed, 3 skipped, 0 failed.**
2. `npm run lint` — **48 errors, 14 warnings** (62 problems). By rule: `no-unused-vars` 31, `set-state-in-effect` 13, `no-irregular-whitespace` 3, `immutability` 1; warnings: `exhaustive-deps` 12, unused disable directive 2.
3. `npm run build` — passed on the same day (US-REL-01 check).
4. `npm audit` — 22 findings (4 critical, 9 high, 9 moderate); runtime only: 4 findings (3 high, 1 moderate). The criticals are dev tools.
5. `axios` — in `dependencies`, imported nowhere in `src/`.
6. CI — no `.github/` folder, no workflow, no formatter, no coverage provider.
7. Sprint 5 screens — none found beyond the evidence, application-review, and apply flows.
8. **Not run:** coverage (no provider), a CI run, any manual or QA test case, and a line-by-line audit of whether each existing test asserts every acceptance criterion.

---

## 13. Implementation status (24 Dec 2026)

Done now: the parts that need no answer and cannot change behaviour. Left for last: anything that could break a screen or that needs the user's approval. Nothing is committed.

### Done

| Plan task | What changed |
| --- | --- |
| 2 | `SkillMatrix.jsx`: three non-breaking spaces between a count and its label are now an explicit `{"\u00a0"}`. Rendering is identical. |
| 3 | `Login.jsx` / `useGoogleSignIn.js`: the hook now passes its own `setError` as the second argument of the credential callback, so `handleGoogleCredential` no longer reads a value declared after it. Same behaviour. |
| 4 (part) | 17 unused imports, variables, and arguments removed where they were plainly dead: `App.jsx` (the unused `CareerRolesPage` and its lazy import), `AddEvidence`, `AssistantView` (`L`, four `lang`), `learner/CareerRolesView` (`L`, `met`), `dashboard/CareerRolesView` (`met`), `CareerJourneyView` (two `pt`), `Dashboard` (`skillsAssessedNote`), and four test files (`STORE_KEY` ×2, `searchFirstPage`, `id`). |
| 6 (part) | The 2 stale `eslint-disable` directives removed (`SkillMatrix.jsx`, `CareerRoles.jsx`). |
| 8 | `package.json`: `"check": "npm run lint && npm test && npm run build"`. No new package. |
| 14 (part) | New tests: `src/__tests__/routeGuards.test.jsx` (7), `learner/__tests__/ProjectDetailsView.test.jsx` (8, includes the duplicate-application refusal, TC-10), `auth/__tests__/RegisterWizard.test.jsx` (7, TC-01 steps 1–2). |

### Results after this pass

- `npm test`: **87 files, 568 passed, 3 skipped.** One full run showed a single timeout in `TalentLists` ("sends an invitation…", 4.2 s of a 5 s limit under parallel load). It passed alone (1 s) and in the next full run. It is a timing flake, not a defect, and a flaky test weakens a merge gate. Give it a longer timeout later, with the team's agreement.
- `npm run lint`: **27 errors, 12 warnings** (was 48 / 14). Remaining errors: 13 `set-state-in-effect` and 14 `no-unused-vars`. No new file has a problem.
- `npm run build`: passes.

### Left for last (not done on purpose)

| Item | Why it waits |
| --- | --- |
| 13 `set-state-in-effect` errors | Each one changes when a screen sets state. Needs the screen's author and a test first (Phase A step 5). One of them is in `useGoogleSignIn.js`, which the Login screen depends on. |
| 14 `no-unused-vars` errors | They may hide unwired features, not dead code. Listed below. Removing them could delete work in progress. |
| 12 `exhaustive-deps` warnings | A wrong dependency array causes loops. Policy is Q8. |
| Dependencies (`axios`, `react-router-dom`, `vitest` / `jsdom`) | Q3 needs the user's approval. |
| Formatter, coverage provider | Q2, Q4, new packages. |
| CI workflow, branch protection | DevOps (Q1). |
| Sprint 5 tests, dead-code removal | Q5, Q6. |

The 14 `no-unused-vars` errors left, and what they suggest:

| Where | Name | Looks like |
| --- | --- | --- |
| `RegisterStep1.jsx:18` | `generatePassword` | A helper whose button is gone. |
| `dashboard/CareerRolesView.jsx:568, 770`, `learner/CareerRolesView.jsx:842, 1055` | `onSaveToggle`, `onSelect` | Props that are accepted but never used. Possibly a click that was never wired. |
| `Dashboard.jsx:369` | `alive` | A cancel flag that is set but never read, so `loadDashboardData()` can still set state after unmount. Probably a real bug. |
| `AssistantView.jsx:855, 873, 894` | `DEMOS`, `scenario`, `loadScenario` | Demo scaffolding. |
| `LearnerWorkspace.jsx:9, 58, 189` | `MentorView`, `recommendations`, `title` | An import that no route renders, and values that are computed but not shown. |
| `TalentDiscoveryView.jsx:84, 724` | `scene`, `loadError` | Q6 (the prototype). A load error that is never shown. |
| `Login.jsx:101` | (none now) | Fixed in the last step. |

### New findings from the tests

1. **Unreachable screens in `ProjectDetailsView`.** `DuplicateScreen`, `IneligibleScreen`, and `ExpiredFullScreen` exist but the `renderContent` switch never shows them. A duplicate application is handled by the generic error on the confirm screen, which shows the server's message and stays put. That passes TC-10 as written, but the purpose-built screens are dead code. Product decision: use them or delete them.
2. **Apply form labels are not linked to their fields.** The two `<label>` elements (motivation and hours) have no `htmlFor`, so a screen reader announces the fields with no name. The test finds them by placeholder. Feeds US-REL-03 (gap 5).
3. **The Apply button is not disabled** when the server says `eligibility.eligible === false`. Only a banner appears. Not changed here. Check against the TC-08 / eligibility rules with the team.
