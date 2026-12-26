# Plan: US-REL-03 — Accessibility, Arabic Localization & Usability (frontend part)

**Story:** US-REL-03 (Sprint 6)  
**Source:** [docs/sprint-6.md](./sprint-6.md) §17  
**Contract source:** `docs/docs.json` (local, gitignored), read with targeted lookups only. This story is almost all UI, so the API surface is small (§4).  
**Scope:** Frontend only. Contrast standard, Arabic scope, QA runs, and the usability test are hand-offs (§10).  
**Status:** Implementation plan. No application code in this document. Every count below comes from a scripted scan of `src/` on 24 Dec 2026. Counts are rough where marked "about". They size the work. They are not a defect list.

The sprint gives the frontend three tasks:

1. Fix keyboard traps and focus order.
2. Add missing labels and text alternatives.
3. Complete Arabic translations and RTL styles for the agreed scope.

**The Arabic scope is not decided.** The story says it depends on SRS Open Decision OD-10, and the contrast standard is OQ-62. Neither is answered in `sprint-6.md`. This plan therefore sizes the work per screen group (§2.3) and asks the team to pick the scope (§10, Q1) before the translation phase starts. The accessibility phases do not depend on it.

Do not claim a screen passes keyboard, contrast, or RTL checks from reading code. A screen is "checked" only after a person has used it (QA TC-17 and the keyboard walkthrough). The tests in this plan guard against regressions. They do not replace that.

---

## 1. Goal and acceptance criteria

### Goal

Every core workflow can be completed with a keyboard, shows where focus is, has text for what is only shown as an image, icon, or colour, and works in English and Arabic with a correct right-to-left layout. Score visuals say what they mean in words.

### Acceptance criteria (frontend ownership)

| ID | Criterion | Frontend responsibility |
| --- | --- | --- |
| AC-01 | Keyboard-only walkthrough passes for all core workflows | Remove click-only controls (§2.2 item 1), keep focus order logical, make dialogs trap and restore focus. QA runs the walkthrough. |
| AC-02 | Automated and manual contrast and focus checks pass | Restore visible focus where it was removed (§2.2 item 2). Fix text colours that fail the standard once OQ-62 names it. Automated checks need a tool decision (Q3). |
| AC-03 | Text alternatives exist for images, icons, and status indicators | Close the gaps in §2.2 item 5. Status shown only by colour gets a word. |
| AC-04 | TC-17 passes for the agreed Arabic scope | Fix the string lookup bug (§2.3, gap A), translate the screens in scope, check RTL. |
| AC-05 | Score visuals have labels and explanations | Learner score visuals expose value and meaning (§2.2 item 6). |
| AC-06 | A moderated usability test with first-time students is recorded | Not frontend. FE fixes what the test finds, if the team schedules it inside the sprint. |

Business rules with a frontend side: BR-01 (clear language and actionable errors), BR-02, BR-03, BR-04, BR-05, BR-07, BR-08 (field validation, kept input, empty / loading / error states), BR-09 (responsive). BR-06 (first-time student) is for the usability test.

---

## 2. What already exists

Inspected: `src/main.jsx`, `src/App.jsx`, `src/preferences/*`, `src/i18n/*` (all files), `src/components/company/sprint4Messages.js`, `src/landing/lib/i18n.jsx`, `index.html`, `.cursor/rules/project-architecture.mdc` §4 and §5b, plus scripted scans of every `.jsx` and `.css` file under `src/`.

### 2.1 Ready (keep, do not rebuild)

| Piece | What it does today |
| --- | --- |
| Language and direction | `PreferencesProvider` writes `<html lang>` and `<html dir>` (`ar` → `rtl`) and saves the choice in `localStorage` (`skillspan.preferences.v1`). The landing page uses the same preference. |
| Language switchers | Landing nav toggle, learner Settings, company Settings (radio group with `lang` / `dir` on each option), company Pending screen. `?lang=ar` works on the landing page. |
| Three string systems | `useI18n().t(key)` for `messages.js`; `useUiText().L("English phrase")` for learner screens; `useCompanyI18n()` for company screens. `useProjectsText()` for projects. Landing has its own `content/en.js` + `ar.js`. |
| Key parity | A scripted check found **no missing or extra Arabic keys**: `sprint4Messages` 770/770, `messages` 589/589, `projectsMessages` 292/292. Only 3 Arabic values equal their English text (`team.gapItem`, `tal.save.option`, `settings.english`). Check them by hand. They may be intentional. |
| Company workspace | Has `<main>`, `dir={dir}` on its shells, `role="progressbar"` with values on its bars, dialogs with Escape handling (`DiscardDialog`, project dialogs, settings), `aria-live` / `role="alert"` for errors (89 uses across the app). |
| Learner shell | `<nav aria-label="Main navigation">`, `<main>`, logout modal with Escape. |
| Landing | "Skip to content" link, `<main id="main">`, `lang` and `dir` set on its root, `alt` text from the dictionary. |
| Motion | `prefers-reduced-motion` is handled in 14 stylesheets. |
| Logical CSS | About 168 logical declarations (`margin-inline`, `padding-inline`, `inset-inline`, `text-align: start`) against about 108 physical ones (`margin-left`, `text-align: right`, …). RTL overrides exist for company, learner shell, profile / settings, landing, and auth polish. |
| Mixed-direction text | `dir="auto"` on user-written text; `dir="ltr"` on emails, phones, URLs; `src/utils/textDirection.js`. |
| Alt text | Only 2 `<img>` tags lack `alt` in the scan, and one of them has `alt=""` on its next line (a multi-line match). The other (`Scene3D`) takes `alt` from the dictionary. So images are in good shape. |
| Icon-only buttons | The scan found no icon-only `<button>` without `aria-label` (single-line matches only). |

### 2.2 Accessibility gaps found

Each item says what the scan saw and what it does **not** prove.

| # | Gap | Evidence | Why it matters | What it does not prove |
| --- | --- | --- | --- | --- |
| 1 | **Click-only controls.** `onClick` on `<span>` / `<div>` / `<tr>` with no `role` and no `tabIndex`, so a keyboard cannot reach or use them. | 27 places in 18 files. Worst group: the auth and company wizard links ("Create a new account", "Log in", "Reset password", "log in") and the password show/hide toggles (`cl-pass-toggle`, `cfp-pass-toggle`, `c-pass-toggle`). Also the two terms / privacy checkbox cards in `CompanyStep4`, `SkillMatrix` category and skill rows, `CareerRoles` skill rows, the learner sidebar footer, the dashboard `ProjectsByState` table rows, and the `SkillMatrix` modal overlay. | A keyboard user cannot sign in via the company screens' links, cannot show a password, cannot accept the company terms, and cannot open a skill. These sit on core workflows (NFR-USA-02). | The scrim in `CompanyLayout` (`aria-hidden`) and a modal overlay that only closes on a mouse click are not defects by themselves, as long as Escape and a button also close the dialog. |
| 2 | **Focus outline removed.** `outline: none` / `0` in 41 places. `:focus-visible` rules exist in 39. | The removals are mostly on text inputs and buttons in auth, assessment, evidence, search, and user-menu styles. Some have a replacement (border colour or shadow). Several, such as `authPolish.css:135,157` with `!important`, need a look. | Without a visible indicator, keyboard users lose their place (NFR-USA-03). | The scan cannot tell which removals have an equivalent indicator. Each needs a person tabbing through the screen. |
| 3 | **No global focus rule.** `index.css`, `App.css`, `responsive.css`, and `theme-accent.css` have no `:focus-visible` default. Focus styling depends on each stylesheet. | Scan. | Any control in a stylesheet that forgot it has the browser default or nothing. A single shared baseline makes the rest a detail. | Whether the browser default shows on a given background. |
| 4 | **Dialogs are not all dialogs.** 9 files use `role="dialog"` / `aria-modal`. 11 handle Escape. Focus trapping and focus return are done by hand (12 files call `.focus()`). | `SkillMatrix` modals (`sm-modal-overlay`) are plain `div`s with no role (the "duplicate skill" modal at `SkillMatrix.jsx:1000`). The learner `AppLayout` and `RegisterChooser` use dialog roles. | A keyboard user can tab out of an open modal into the page behind it. | Which dialogs already trap focus. Needs a keyboard pass. |
| 5 | **Text alternatives.** 238 hand-written `<svg>` in JSX, 210 without `aria-hidden`, `role`, or `<title>` (icon libraries add `aria-hidden` themselves, so most are probably decorative but unmarked). Status shown by a coloured dot or chip needs a word. | Scan. | NFR-USA-04. An unlabeled svg is read as noise or skipped. | Which svgs carry meaning. Review each. |
| 6 | **Learner score visuals.** Only the company workspace uses `role="progressbar"` with `aria-valuenow`. On the learner side the scan found one `role="img"` with a label (`learner/ProfileView.jsx:326`, the ring) and one in `AppLayout`. Readiness score, skill level bars, confidence, and recommendation scores on the dashboard, roadmap, skill matrix, and recommendations are not exposed as values. | Scan. Sprint text: "labels and not by color alone" (REC-02 BR-09, REL-03 BR-07). | NFR-USA-07 / AC-05. | Whether each visual already prints the number or a label next to it. Check the screens. |
| 7 | **Low-contrast text colours are used a lot.** `#94a3b8` (34 uses), `#97a0bd` (34), `#9297a8` (16), `#9ca3af` (8) as text colours. On white they are about 2.5–2.7 : 1, below 4.5 : 1 for normal text. On the dark navy sidebar the same greys can pass. | Scan of `color:` declarations. | NFR-USA-03. | The background behind each use. Many are on dark surfaces, where they pass. The standard (WCAG level) is not chosen yet (OQ-62). |
| 8 | **`<html lang="en">` in `index.html` is correct until the provider runs.** Arabic users get `lang="en"` for the first paint. | `index.html:2`. | Screen readers may pick the wrong voice for the first moment. | n/a |
| 9 | **Tailwind CDN script in `index.html`.** | `<script src="https://cdn.tailwindcss.com">` (the browser console warns it is not for production). | Not an accessibility issue. Noted because it came up in the console. Out of scope here. Belongs to US-REL-02 / DevOps. | n/a |

### 2.3 Localization gaps found

| # | Gap | Evidence | Impact |
| --- | --- | --- | --- |
| A | **Project strings do not translate on the learner side.** `PROJECTS_AR` is keyed `projects.<id>`, but `uiText()` looks up the English phrase. A scripted call returned the English text for "Project details", "Learning outcome", "No roadmap yet", and "View Roadmap →". Generic phrases ("Refresh") translate. | `uiText('ar', …)` run through Vitest. Of 594 `L("…")` calls in `src/`, **168 exist only in the projects table, so they stay English in Arabic.** Affected screens: `ProjectDetailsView` (about 99 strings), `ProjectsView` (about 38), `Dashboard.jsx` (about 29). One string has an empty Arabic value (`there`, row `d_d850f04c`). | The Arabic translations already exist. The lookup does not find them. This is the single cheapest large win in the story. The fix is in `useUiText.js` (map the English text to the table), not new translations. |
| B | **Screens with no translation at all.** 62 `.jsx` files use none of the i18n hooks. Grouped: auth (16 files: login, register steps, OTP, forgot / reset password, role choice, session expired), company onboarding (`CompanyLogin`, `CompanyWizard`, `CompanyStep1–5`, `CompanyForgotPassword`), assessment (10 files: wizard, intro, results, profile setup), older `dashboard/*` views (`CareerJourneyView`, `CareerRolesView`, `DashboardView`, `ProjectsView`, `LogoutModal`), `AssistantPanel`, `MentorView`, `TalentDiscoveryView`, `CareerRoles`, `UserMenu`, `SearchableSelect`, `Evidence*` (detail, reviewer, shared). | Scripted check for the i18n imports. | Some of these may be dead or replaced (several `dashboard/*View` files have `learner/*View` twins that are routed). Which are live must be checked against `App.jsx` before any translation work. The live ones are mainly auth, assessment, company onboarding, and the evidence detail / reviewer screens. |
| C | **No language switch before sign-in.** Login, register, and forgot-password screens are English only and have no language control. The landing page has one. | `Login.jsx` and the others. | A first-time Arabic student (BR-06, NFR-USA-06) meets English forms before they can reach Settings. If auth is in scope for Arabic (Q1), a switch and translations are needed together. |
| D | **Locale is not sent to the API.** `SEND_ACCEPT_LANGUAGE = false`. The docs mention `locale` on `POST /auth/register` (`en` / `ar`, nullable) and on `PATCH /auth/me` (string). No `Accept-Language` appears in the docs. The client sends neither. | `docs.json` lookups and `cacheConfig.js`. | Server messages (validation errors, emails, notifications) arrive in English whatever the page language. See Q2. |
| E | **No automated parity or coverage check.** The scan above ran once. Nothing in the suite fails when a key is missing in Arabic or when an `L()` phrase has no entry. | Test folders. | A parity test is cheap and stops drift (Phase C). |
| F | **API text is shown as sent.** By design. Project titles, notification text, and skill names come from the server (`skillLabel` already prefers the API's own Arabic name). | Architecture rule §4. | Not a frontend defect. Document it so QA does not log it as a missing translation. |

### 2.4 Responsive

More than 90 media queries, mostly at 900, 560, 820, 760, 480 and 640 px, and the viewport meta tag is correct. No scan can say whether a screen works at 360 px wide. That belongs to the manual pass (§7 Phase F). The sprint asks for "supported desktop and mobile browsers" and does not list them (Q4).

---

## 3. Stack and architecture constraints

- React 19, Vite 8, Vitest, ESLint flat config. **No new npm package without the user's explicit permission.** The automated accessibility check (Q3) needs one, so it waits for that answer.
- Use the existing string systems. Do not add an i18n library. Every new string goes into **both** `en` and `ar`. Placeholders are `{name}`.
- Non-component helpers use the module-level `L()` from `currentLang.js`, never a hook.
- Prefer logical CSS (`inline-start`, `inline-end`, `margin-inline`). Overrides go under the existing selectors (`:root[dir="rtl"]`, `[dir='rtl'] .cw`, `.landing-root[dir='rtl']`).
- Keep `data-theme` / `data-accent` only on surfaces that already support them. Do not invent a company dark theme.
- Use native elements first (`<button>`, `<a>`, `<input type="checkbox">`). Add ARIA only when no native element fits.
- Do not change how a screen looks in English unless a change is needed for focus or contrast. When it is, tell the designer.

UI quality follows architecture §5b: readable copy, even spacing, working RTL on the screens in scope.

---

## 4. API contracts

Almost none. Two fields exist that this story may use:

| Item | Docs | Note |
| --- | --- | --- |
| `POST /v1/auth/register` body `locale` | `string`, `en` / `ar`, nullable. | Register does not send it today. |
| `PATCH /v1/auth/me` body `locale` | `string`, no enum. | Company Settings changes language only in the browser. It does not save it. |
| `Accept-Language` | Not mentioned anywhere in the docs. | Do not turn on `SEND_ACCEPT_LANGUAGE` until the backend says whether it changes any answer (Q2). |
| `name_ar` | Appears in the docs. `skillLabel` already reads `skillNameAr` / `name_ar`. | No change. |

Server error text stays as sent, except where this client already replaces it with its own copy (419, lockout).

---

## 5. UI states

| State | Rule |
| --- | --- |
| Focus | Every interactive element shows a visible focus indicator that meets the chosen contrast level, on light and dark surfaces. |
| Click-only control | Becomes a real `<button>` (action) or `<a>` / router `Link` (navigation), styled as before. No `role="button"` on a `span` unless a native element is impossible. |
| Password toggle | `<button type="button" aria-label="Show password" aria-pressed>` with the label in the page language. |
| Checkbox card | A real checkbox inside a `<label>`. The card styling follows `:has(:checked)` or the existing class. |
| Dialog | `role="dialog"`, `aria-modal="true"`, `aria-labelledby`. Focus moves in on open, stays inside, returns to the opener on close. Escape closes it unless it holds unsaved input (then it asks first). |
| Score visual | Number or label shown in text, plus `role="meter"` / `progressbar` with `aria-valuenow`, `aria-valuemin`, `aria-valuemax`, and an `aria-valuetext` that says what it means ("Readiness 72 of 100, intermediate"). Colour is never the only carrier. |
| Status chip / dot | Always has a word, not a colour alone. |
| Language change | The page updates `lang` and `dir` at once, and the focus stays on the control that was used. |
| Arabic screen | All visible text in Arabic except API content, proper nouns, code, emails, phone numbers, and URLs. Numbers follow the current convention (decide with the team, Q5). Icons that point (arrows, chevrons) are mirrored. |
| Mixed text | User-written text uses `dir="auto"`. Emails, phones, and URLs use `dir="ltr"`. |

---

## 6. Files

### Create

| File | Purpose |
| --- | --- |
| `src/i18n/__tests__/parity.test.js` | Fails when a key is missing from `ar` in `messages`, `sprint4Messages`, or `projectsMessages`, or when an `L()` phrase used in `src/` has no Arabic entry. |
| `src/i18n/__tests__/uiText.test.js` | `uiText('ar', …)` translates a phrase that lives only in the projects table. |
| `src/components/common/PasswordToggle.jsx` (or reuse an existing one) | One accessible show / hide button for the auth and company forms. |
| `src/components/common/useFocusTrap.js` | Small hook for dialogs that do not trap focus yet (no library). |
| `src/components/__tests__/keyboard.test.jsx` | Regression tests for the controls fixed in Phase A. |

### Modify

| File | Change |
| --- | --- |
| `src/i18n/useUiText.js` | Look up the projects table by English text (gap A). Fill the empty Arabic value for `there`. |
| `src/index.css` (or `theme-accent.css`) | One shared `:focus-visible` baseline, so no screen depends on its own. |
| Auth: `Login`, `RegisterStep1`, `ForgotPassword`; Company: `CompanyLogin`, `CompanyForgotPassword`, `CompanyStep1–5` | Replace click-only `span` links and toggles with `<button>` / `<a>`. |
| `SkillMatrix.jsx`, `CareerRoles.jsx`, `AppLayout.jsx`, `ProjectsByState.jsx`, `EvidenceStatus.jsx` | Rows and heads that act on click become buttons or links. Add dialog roles to the SkillMatrix modals. |
| CSS files with `outline: none` | Keep a visible alternative. Review per file (§2.2 item 2). |
| Learner score components (dashboard, roadmap, skill matrix, recommendations) | `aria-valuetext` or a text label, per §5. |
| `index.html` | Optional: set `lang` from the saved preference before React loads (tiny inline script), so Arabic users do not get `lang="en"` on first paint. |
| Live screens with no translation (Q1) | Add `L()` / `t()` calls and Arabic entries for the agreed scope. |
| `src/i18n/ui/*.js`, `messages.js`, `sprint4Messages.js`, `settingsMessages.js` | New Arabic entries. |
| RTL CSS | Fix what the Arabic walkthrough finds. |

### Do not treat as the US-REL-03 solution

| Item | Note |
| --- | --- |
| Adding ARIA on top of a `div` | Use the native element. |
| Translating API content | Shown as sent (§2.3 F). |
| A new i18n or a11y library | Needs the user's OK. |
| Redesign | Only changes needed for focus, contrast, and RTL. |
| Admin screens | Laravel admin panel. |

---

## 7. Implementation tasks (ordered)

Phases A–C do not wait on any answer. Phase D waits on Q1. Phase E waits on OQ-62 (Q3).

### Phase A — Keyboard and focus (AC-01, AC-02)

1. Add one shared `:focus-visible` baseline in a global stylesheet. Check it on light and dark surfaces.
2. Replace the 27 click-only elements (§2.2 item 1). Start with the sign-in and registration paths, then the company wizard (terms and privacy checkboxes), then skill rows, sidebar footer, and dashboard rows. Keep each element's look.
3. Review each `outline: none` (41). Keep it only where a visible alternative exists. Add `:focus-visible` where it does not.
4. Dialogs: give the `SkillMatrix` modals `role="dialog"`, `aria-modal`, a label, Escape, focus in / trap / return. Check the nine other dialogs with a keyboard.
5. Check tab order on: login, registration (4 steps), forgot password, learner dashboard, skill matrix, projects list and details, recommendations, settings; company login, registration (5 steps), dashboard, projects, applicants, talent search, lists, compare, settings.
6. Add a "Skip to content" link to the learner and company shells (landing has one).

### Phase B — Text alternatives and score visuals (AC-03, AC-05)

7. Review the 210 unmarked `<svg>`. Mark decorative ones `aria-hidden="true"`. Give meaningful ones a `role="img"` and a label, or a visible text nearby.
8. Status chips and dots: add the word where only a colour or icon shows the state.
9. Learner score visuals: expose the number, range, and meaning (§5). Add a short text explanation where the sprint asks for "explanations" (recommendation factors, readiness).
10. Password toggles and other icon buttons: `aria-label` in the page language.

### Phase C — Localization lookup and guards (AC-04)

11. Fix `uiText()` so project strings translate (§2.3 A). This should change 168 call sites at once with no screen edits.
12. Fill the empty Arabic entry (`there`).
13. Add the parity and lookup tests (§6). They fail on a missing key or phrase.
14. Check `ALL_EN` and the `{name}` placeholders still fill correctly in Arabic.
15. Set `<html lang>` early from the saved preference (optional, tiny).

### Phase D — Arabic scope (after Q1)

16. List the live screens (those mounted in `App.jsx`) against the 62 files with no i18n. Drop dead files from the list.
17. For the scope the team picks, add `L()` / `t()` and Arabic entries. Suggested order, because it follows the student's first minutes (BR-06): sign-in, registration, forgot password, role choice, profile setup, baseline assessment, then company sign-in and onboarding, then the evidence detail and reviewer screens.
18. If auth is in scope: add a language control to the auth screens (gap C) that uses the same preference.
19. `PATCH /auth/me` with `locale` on company Settings, and `locale` on register, only after Q2.

### Phase E — Contrast (after Q3)

20. With the standard named, check the greys in §2.2 item 7 against their real backgrounds. Fix text colours that fail. Keep brand colours. Ask UX before changing an accent.
21. Check text on both themes (`data-theme` light and dark) and all four accents on the learner side.

### Phase F — Tests, manual pass, hand-off

22. Unit tests: keyboard activation (Enter / Space) for each control fixed in Phase A; dialog focus return; `aria-valuetext` on score visuals; parity tests; Arabic copy and `dir="rtl"` on the screens translated in Phase D.
23. Full suite green. Lint: do not add new errors (49 errors already exist at `HEAD`, owned by US-REL-05).
24. Manual: keyboard walkthrough, a screen reader spot check, Arabic walkthrough (TC-17) at desktop and 360 px, zoom to 200%. Record results in §12.
25. If an automated checker is approved (Q3), add it to the suite and fix what it finds, in order of severity.

---

## 8. High-level flow

```mermaid
flowchart TD
  A[Phase A: keyboard and focus] --> F[Phase F: tests and manual pass]
  B[Phase B: text alternatives and score visuals] --> F
  C[Phase C: fix uiText lookup, parity tests] --> D[Phase D: Arabic scope]
  Q1{{Q1: Arabic scope}} --> D
  D --> F
  Q3{{Q3: contrast standard}} --> E[Phase E: contrast]
  E --> F
  F --> QA[QA: TC-17, keyboard walkthrough, usability test]
```

---

## 9. Routing map (affected)

| Route | Guard | Notes |
| --- | --- | --- |
| `/`, landing | public | Already bilingual, skip link present. Check focus order only. |
| `/login`, `/get-started`, `/register/*`, `/forgot-password/*` | public | English only today. Click-only links. Scope per Q1. |
| `/company/login`, `/company/register`, `/company/forgot-password` | public | English only. Click-only links and password toggles. |
| `/dashboard`, `/career-journey`, `/career-roles`, `/skill-matrix`, `/projects`, `/assistant`, `/talent`, `/settings` | `RequireAuth` | Mostly translated. Projects strings fixed by Phase C. Score visuals in Phase B. |
| Assessment screens | `RequireAuth` | Not translated. Core workflow for a first-time student. |
| Evidence screens and `/review` | `RequireAuth` | Partly translated. |
| `/company/*` | `RequireCompanyAuth` | Translated. Keyboard and contrast checks. |

---

## 10. Dependencies, open questions, and out of scope

### Depends on

- Team decision on the Arabic scope of the first release (Q1) and the contrast standard (Q3).
- UX review of the new focus style and any colour change.
- QA TC-17 and the keyboard walkthrough on a test build. The moderated usability test (AC-06) is run by the team.
- US-REL-05 owns the existing lint errors.

### Open questions

| # | Question | Why it matters |
| --- | --- | --- |
| Q1 | **What is the Arabic scope of the first release (OD-10)?** Learner and company workspaces only, or also sign-in, registration, the assessment, and the evidence screens? | Decides whether Phase D covers about 60 files or about 10. It is the biggest cost driver of this story. |
| Q2 | Does any API answer depend on language (`Accept-Language` or the saved `locale`)? Will validation errors, notifications, and emails follow it? Should the client send `locale` on register and on `PATCH /auth/me`? | Server text is English today. `SEND_ACCEPT_LANGUAGE` stays off until answered. |
| Q3 | Which standard and level do we test against (OQ-62), for example WCAG 2.2 AA? May we add a dev dependency for automated checks (for example `axe-core` with a Vitest wrapper, or `eslint-plugin-jsx-a11y`)? | Without a standard, contrast work cannot be finished. Without a tool, the automated check in AC-02 is manual only. The project rule says no new package without permission. |
| Q4 | Which browsers and widths count as "supported desktop and mobile browsers" (BR-09)? | Sets the manual responsive pass. |
| Q5 | Arabic-Indic (٠١٢) or Western (0123) digits in Arabic mode? Which date format? | Settings and dashboards show numbers and dates. Today the choice is whatever each screen does. |
| Q6 | Which workflows are "core" for the keyboard walkthrough? Suggested: sign in, register, profile setup, assessment, apply to a project, submit evidence, view recommendations; company sign in, publish a project, review applicants, search talent, shortlist, contact. | Fixes the QA checklist. |

### Out of scope

- Admin screens (Laravel admin panel).
- Translating API-sent content.
- New npm dependencies without permission.
- A redesign or a company dark theme.
- The usability test itself (the team runs it).
- Performance of the Tailwind CDN script (US-REL-02 / DevOps).

---

## 11. Definition of done (frontend)

- [ ] Every control on the core workflows can be reached and used with a keyboard. No click-only `span` / `div` remains on them.
- [ ] A visible focus indicator on every interactive element, on light and dark surfaces.
- [ ] Dialogs trap focus, return it on close, and close on Escape.
- [ ] Images, icons, and status indicators have text where they carry meaning.
- [ ] Learner score visuals expose value and meaning in text.
- [ ] Project strings translate in Arabic. A parity test guards `ar` keys and `L()` phrases.
- [ ] The screens in the agreed Arabic scope are translated, mirrored, and checked by a person at desktop and mobile widths.
- [ ] Text colours meet the chosen standard (after Q3).
- [ ] New strings exist in EN and AR.
- [ ] The full suite stays green. No new lint errors.
- [ ] No new npm dependency without permission.
- [ ] QA results (TC-17, keyboard, contrast) are recorded in §12.

---

## 12. Confirmation result

Scripted checks on 24 Dec 2026. Nothing here replaces a person using the screens.

1. **Key parity** — confirmed: no missing or extra Arabic keys in the three keyed tables.
2. **`L()` lookup** — **defect confirmed**: 168 of 594 phrases exist only in the projects table and stay English in Arabic (`uiText('ar','Project details')` returns the English text). One phrase (`there`) has an empty Arabic value.
3. **Untranslated files** — 62 `.jsx` files import no i18n hook. Which are live is not checked yet.
4. **Click-only controls** — 27 in 18 files.
5. **Outline removal** — 41 declarations. Replacements not checked.
6. **Contrast** — text greys at about 2.5–2.7 : 1 on white are used widely. Backgrounds not checked.
7. **Not run in this pass:** keyboard walkthrough, screen reader, zoom, 360 px layout, RTL visual check, automated contrast, TC-17.
