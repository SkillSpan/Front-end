# Plan: US-COMP-06 — Candidate Evidence Summary & Side-by-Side Comparison

**Story:** US-COMP-06 (Sprint 6)  
**Source:** [docs/sprint-6.md](./sprint-6.md) §9  
**Contract source:** SkillSpan OpenAPI at `https://skillspan.alwaysdata.net/api/documentation` (`/docs?api-docs.json`), read from the signed-in docs session on 23 Dec 2026.  
**Scope:** Frontend only  
**Status:** Implementation plan. No application code in this document.

OpenAPI is the published contract. Where OpenAPI and a live company payload disagree, this plan records both and the frontend must read the live payload. Do not invent field names, verification enums, comparison limits, or routes that neither source confirms. Swagger **Example Value** entries are placeholders.

OpenAPI `servers.url` is `/api`, so documented `/v1/...` paths are called as `/api/v1/...`.

The sprint API section names `GET /api/v1/talent/candidates/{id}/summary`. That path is **not** in OpenAPI. The published summary path is `GET /api/v1/talent/{student}`.

US-COMP-05 already opens this summary from search. US-COMP-07 save / notes / contact controls already sit on the summary page. This story keeps those entry points and does not rebuild lists, notes, contact, or search.

---

## 1. Goal and acceptance criteria

### Goal

As an authorized company representative, open a candidate’s evidence summary and compare selected candidates side by side using the same job-relevant fields, so demonstrated performance can be reviewed fairly without accessing private assessment records.

### Acceptance criteria (frontend ownership)

| ID | Criterion | Frontend responsibility |
| --- | --- | --- |
| AC-01 | Representatives can open a candidate evidence summary | Existing `/company/talent/:id`. Call `GET /api/v1/talent/{student}`. |
| AC-02 | Only permitted fields and references are shown | Render only keys present on the payload. Do not request private assessment records. Email, evaluator identity, per-dimension comments, and `moderation_reason` are withheld by contract. |
| AC-03 | Verified and unverified items are visually distinct and labeled | Skills: OpenAPI `TalentSkill.verified`. Projects: show a verification label only when the payload includes a verification key. |
| AC-04 | Team project items show the candidate’s role and individual contribution | Map published `projects[].role`. Show contribution only if that key arrives. Do not imply ownership of unattributed work. |
| AC-05 | Representatives can compare selected candidates side by side | Existing `/company/talent/compare?ids=`. `POST /api/v1/talent/compare` with `student_ids`. |
| AC-06 | Comparison uses the same fields and evidence period for all candidates | Same table rows for every column. Show an evidence period only when the payload includes one. |
| AC-07 | Missing evidence is identified | Empty cells say no evidence / not available. Do not invent project or evaluation rows the payload did not return. |
| AC-08 | Hidden candidates and hidden fields are not disclosed (TC-24) | Invisible profile → 404, same empty/not-found copy. Comparison drops unavailable ids and shows a count only. |
| AC-09 | The human-review notice is displayed in the comparison | Existing banner on the compare screen. Keep it on every successful comparison. |

---

## 2. What already exists

Inspected: `CandidateSummary.jsx`, `TalentCompare.jsx`, `talentApi.js`, `talentUi.jsx`, `talentMock.js`, `selection.js`, `TalentSearch.jsx`, `src/App.jsx`, `src/cache/cacheConfig.js`, `src/components/company/sprint4Messages.js`, `src/components/company/__tests__/TalentEvidence.test.jsx`, `src/components/company/__tests__/TalentCompareLive.test.jsx`.

### Ready (reuse, do not rebuild)

| Piece | What it does today |
| --- | --- |
| `/company/talent/:id` | Summary page: skills, projects, evaluations, privacy note, compare pick, loading / 404 / error. |
| `/company/talent/compare` | Side-by-side table, human-review banner, removed-count banner, pick-at-least-two empty state. |
| Search / summary compare tray | `selection.js` keeps ids in `sessionStorage`. Search cards and the summary can add up to `COMPARE_MAX` (4). |
| `GET /api/v1/talent/{student}` | `getCandidate` already calls this path. 404 is treated as “candidate not available”. |
| `POST /api/v1/talent/compare` | Live helper already posts `{ student_ids }`. `TalentCompareLive.test.jsx` records a live 200 with `students`, `skills`, `unavailable`. |
| i18n | `tal.sum.*`, `tal.cmp.*`, `tal.nf.*` already exist in `en` and `ar`. |
| Tests | Preview summary/compare tests plus live compare normalizer tests. |
| COMP-07 actions on the summary | Save, notes, invite/message stay on the page. They are not this story’s write scope. |

### Gaps against the current OpenAPI and the recorded live compare payload

| Gap | Evidence |
| --- | --- |
| Sprint summary path is unused and unpublished | Sprint names `GET /api/v1/talent/candidates/{id}/summary`. OpenAPI path is `GET /v1/talent/{student}`. Keep calling `/api/v1/talent/{student}`. |
| Profile `evaluation` is an aggregate object | OpenAPI: `evaluation { authorized, evaluations_count, overall_rating, criteria_scores[{ key, score }], reviewed_at }`. Current mapper reads `evaluations[]` with `project`, `summary`, `score_band`. A live OpenAPI profile would render “No evaluations shared yet.” |
| Profile project shape | OpenAPI project keys: `id`, `title`, `type`, `role`, `sponsor_org`, `state`, `joined_at`, `left_at`. No `verification_state`, `contribution`, `team_role`, or `completed_at`. Mapper already accepts `role`. UI currently treats missing verification as self-declared. |
| Profile contact flag | OpenAPI publishes `contactable`. Summary uses `contact_allowed !== false`, so a missing `contact_allowed` leaves contact enabled even when `contactable` is false. |
| Profile identity extras | OpenAPI also publishes `bio`, `specialization`, `university_name`, `academic_level`, `availability`, `preferred_work_type`, `career_status`, `enrollment_status`, `graduation_status`, `expected_graduation`, `interests`, `completeness_percent`, `visibility`. The summary header currently joins `careerRole` and `location`. `location` is not on the profile schema. |
| Skills | OpenAPI `skills[]` is `TalentSkill` (`name`, `level`, `max_level`, `verified`, `category`, `evidence_count`). Mapper already reads `verified` and `max_level`. Summary chips already use `SkillChip`. |
| Compare OpenAPI body | Request requires `student_ids`. Item schema is an open object. Live FE already sends integer ids. Keep sending integers. Do not invent another body key. |
| Compare OpenAPI response | `data` is an open object. Inner keys are unpublished in OpenAPI. |
| Compare live payload already seen | `POST /api/v1/talent/compare` `{ student_ids: [68, 25] }` returned `students[]`, `skills[]` matrix (`name`, `category`, `levels[studentId]`, `verified[studentId]`), `unavailable[]`. No `evidence_period`, `candidates`, or `removed_count` on that live answer. |
| Compare UI vs live payload | For the `students` shape, `normalizeComparedStudent` sets `projects: []` and `evaluations: []`, then always adds limitations `no_projects` and `no_evaluations`. That states the candidate has none, even when the endpoint simply omitted those rows. |
| Compare skill ceiling | Table cells hardcode `/5`. Live skills publish `max_level`. |
| Compare max | Sprint OQ-50 leaves the maximum unconfirmed. UI uses 4. OpenAPI does not publish a max. Keep 4 until a contract names another number. |
| Live company profile unseen | Docs session on 23 Dec 2026 could read the OpenAPI schema. This planning pass did not capture a company `GET /talent/{student}` body. |
| Preview mock is not the live contract | `talentMock.js` still uses `verification_state`, `team_role`, `contribution`, `evaluations[]`, `contact_allowed`. Keep it for preview tests only. |

---

## 3. Stack and architecture constraints

Stick to the existing app. **Do not add libraries.**

| Layer | Existing choice |
| --- | --- |
| UI | React 19, JSX, Vite 8 |
| Routing | `/company/talent/:id` and `/company/talent/compare` under `RequireCompanyAuth` |
| HTTP | `companyRequest` / `liveCall` via `src/api.js` `fetch`. No axios. |
| Session | Company cookies, existing 401 session-expired flow |
| Cache | `GET /api/v1/talent/{id}` already matches the talent `CACHE_RULES` row. `POST /compare` is not a cached GET. |
| Styling | Company `cw-*` / `cw-tl-*` in `talent.css` and workspace CSS. No learner `ps-*`. No evidence Tailwind on these pages. |
| i18n | `useCompanyI18n()` `tal.*` in `sprint4Messages.js`, both `en` and `ar` |
| Tests | Vitest + Testing Library. Existing `TalentEvidence.test.jsx` and `TalentCompareLive.test.jsx` |

React talks only to Laravel `/api/v1`. Do not call FastAPI. Do not treat `VITE_COMPANY_PREVIEW` mock rows as the live contract.

---

## 4. API contracts

### 4.1 Candidate profile — confirmed path

```
GET /api/v1/talent/{student}
```

OpenAPI summary: get one student’s talent profile. Description: identity block plus the three tabs the UI draws (`skills`, `projects`, `evaluation`). Same visibility as the list. A student the caller may not see is **404, never 403**. The same 404 covers an unknown id, a private profile, a student who did not consent, and another tenant. Email is omitted on purpose.

Auth / gate (OpenAPI): sanctum, active account, approved organization, company-admin role.

Path: `student` integer.

200 `data` keys published by OpenAPI:

`id`, `name`, `bio`, `career_role` `{ id, slug, title }`, `specialization`, `university_name`, `academic_level`, `career_status`, `enrollment_status`, `graduation_status`, `expected_graduation`, `availability`, `preferred_work_type`, `interests[]`, `completeness_percent`, `visibility`, `contactable`, `readiness { score, band }`, `skills[]` (`TalentSkill`, up to 20, highest level first), `projects[]` (up to 20), `evaluation`.

`projects[]` item keys: `id`, `title`, `type`, `role`, `sponsor_org`, `state`, `joined_at`, `left_at`.

`evaluation`: `authorized`, `evaluations_count`, `overall_rating`, `criteria_scores[{ key, score }]`, `reviewed_at`. `authorized: false` means nothing finalized to show; other evaluation fields are then null/empty. `criteria_scores[].key` enum: `quality`, `commitment`, `communication`, `collaboration`, `creativity`, `problem_solving`, `delivery`.

Errors: 401, 403 (`COMPANY_ADMIN_ONLY`, inactive account, or organization not approved), 404.

**Not published on the profile schema:** `location`, `languages`, `top_skills`, `evaluations[]`, `verification_state`, `contribution`, `team_role`, `completed_at`, `rationale`, `limitations`, `contact_allowed`, `updated_at`, `data_freshness`, email.

**Live 23 Dec 2026:** company profile body **unseen** in this planning pass. When a company session returns a profile, map only keys that are present.

### 4.2 Comparison — confirmed path, open response schema

```
POST /api/v1/talent/compare
```

OpenAPI request: required `student_ids` array. Item schema is an open object.

OpenAPI 200: `success`, `message` (“Candidates compared successfully.”), `data` open object, `request_id`.

Errors: 401, 403, 422.

**Live payload already recorded** in `TalentCompareLive.test.jsx`:

```
{ students: [...], skills: [{ name, category, levels, verified }], unavailable: [] }
```

Live student keys on that sample: `id`, `name`, `career_role`, `specialization`, `university_name`, `readiness`, `completeness_percent`, `contactable`, `skills[]` (`TalentSkill`, described in code comments as top 5). The top-level `skills` matrix is the union of skill names, with per-student `levels` and `verified`. A `null` level means that student has no value for that skill.

That live sample did **not** include `projects`, `evaluation` / `evaluations`, `evidence_period`, `candidates`, or `removed_count`.

Preview mock still returns `{ evidence_period, candidates, removed_count }`. Live mapping must keep accepting the `students` shape first.

### 4.3 Unpublished for this story

| Item | Status |
| --- | --- |
| `GET /api/v1/talent/candidates/{id}/summary` | Sprint draft name. Not in OpenAPI. Do not call. |
| Compare max | OQ-50. OpenAPI silent. UI stays at 4. |
| Compare `evidence_period` | Not on the recorded live payload. Show only if a later live body includes it. |
| Project verification / contribution keys | Not on the OpenAPI profile project item. Show only if a live profile includes them. |
| Per-project evaluation summaries | Not on the OpenAPI `evaluation` object. Do not invent `evaluations[].summary`. |
| Dashboard permission key `can_search_talent` | Open object. `TODO(api)`. Summary/compare inherit the existing company talent gate. |

Related paths that exist and are **out of this story’s write scope**: `/talent`, `/talent/filters`, `/talent/lists*`, `/talent/candidates/{student}/notes`, `/contact`, `/contact-all`, `/funnel`.

### 4.4 FE rules

- Call `GET /api/v1/talent/{student}`, never `/talent/candidates/{id}/summary`.
- Read `career_role.title` when `career_role` is an object; if a live row still sends a string, show that string.
- Skills: use `TalentSkill.verified` and `max_level` when present.
- Projects: map `role`. Show `joined_at` / `left_at` / `state` / `sponsor_org` / `type` only when present. Show verification and contribution only when those keys arrive. A missing verification key is unlabeled, not “self-declared”.
- Evaluations: if the payload has OpenAPI `evaluation`, render that aggregate (`authorized`, count, overall rating, criteria scores, reviewed date). If `authorized` is false or the object is absent, say evaluations are not available. If a live payload still sends `evaluations[]`, keep rendering those rows.
- Contact on the summary: prefer `contactable` when that boolean is present; otherwise keep the current `contact_allowed` fallback.
- 404: existing “Candidate not available” copy. Do not say the student exists.
- Compare: POST `{ student_ids }` with the selected integer ids. Read `students` + `skills` matrix + `unavailable` when those keys arrive.
- Compare missing cells: “No evidence” / not available. Do not add `no_projects` / `no_evaluations` unless the payload itself says that.
- Hidden / unavailable compare ids: count only. Do not name them.
- Human-review notice stays visible on the compare page.
- 403: permission / organization message from the server. 422: server `message`. 401: existing session flow.
- Consent re-check stays on the backend. The frontend does not keep a previously loaded hidden profile on screen after a 404.

---

## 5. UI states

| State | When | UI |
| --- | --- | --- |
| Loading summary | First profile fetch | Existing skeleton |
| Summary ready | 200 profile | Skills, projects, evaluation block, permitted identity fields |
| Summary 404 | Invisible / unknown / other tenant | Existing not-found card |
| Summary 403 / error | Gate or server error | Existing `PageFailure` / Retry |
| Compare needs picks | Fewer than 2 ids | Existing pick empty state |
| Compare ready | 200 and at least 2 visible students | Same-field table + human-review notice |
| Compare hidden ids | `unavailable` or removed count > 0 | Count banner, no names |
| Compare too few after removal | Fewer than 2 visible students remain | Existing “not enough” state |
| Compare 422 / error | Validation or server error | Server message, Retry |
| Missing skill / project / evaluation cell | Key absent or level `null` | No evidence / not available |

RTL: company `[dir='rtl'] .cw` already exists. New strings go in `sprint4Messages.js` `en` and `ar`. Criteria-score labels, if shown, need both languages; the API sends enum keys, not display labels.

---

## 6. Files

### Create

None required. The summary page, compare page, API module, selection helper, and tests already exist.

Optional later: a focused profile-normalizer test if the screen tests stay preview-only.

### Modify

| File | Change |
| --- | --- |
| `src/components/company/talent/talentApi.js` | Map OpenAPI profile `projects[].role`, `evaluation` aggregate, `contactable`, and `TalentSkill`. Keep compare `students` / `skills` / `unavailable`. Stop inventing empty project/evaluation claims on the live compare shape. Keep `TODO(api)` only on still-unpublished keys. |
| `src/components/company/talent/CandidateSummary.jsx` | Render the published profile fields. Evaluation aggregate instead of assuming `evaluations[]`. Do not label a project verified/self-declared without a verification key. Show contribution only when present. |
| `src/components/company/talent/TalentCompare.jsx` | Same fields for every column. Use `max_level` in skill cells. Missing project/evaluation/freshness rows stay “no evidence” unless the payload includes those rows. Keep the human-review notice. |
| `src/components/company/talent/talentUi.jsx` | Already uses `max_level` on `SkillChip`. No compare-table change belongs here unless a shared cell helper is extracted. |
| `src/components/company/sprint4Messages.js` | Any new labels in `en` and `ar` (evaluation aggregate, not-available, criteria keys if displayed). |
| `src/components/company/__tests__/TalentEvidence.test.jsx` | Keep preview tests. Add OpenAPI-shaped profile coverage if the screen can mount a mocked live GET. |
| `src/components/company/__tests__/TalentCompareLive.test.jsx` | Keep the recorded live compare shape. Assert missing project/evaluation rows are not reported as “none”. |

### Do not treat as the US-COMP-06 solution

| File | Note |
| --- | --- |
| `TalentSearch.jsx` | US-COMP-05. Keep the open/compare entry points. |
| `TalentLists.jsx` | US-COMP-07 |
| Learner `/talent` (`TalentDiscoveryView`) | Unrelated prototype |
| `talentMock.js` | Preview only |
| `GET /api/v1/talent/candidates/{id}/summary` | Unpublished sprint name |

---

## 7. Implementation tasks (ordered)

### Phase A — Align the profile contract

1. Keep `GET /api/v1/talent/{student}`.
2. Normalize `career_role` as object or string.
3. Normalize `skills` from `TalentSkill`.
4. Map projects from published keys. Do not treat a missing verification key as self-declared.
5. Map OpenAPI `evaluation` aggregate. Keep `evaluations[]` only when that array is actually present.
6. Read `contactable` for the summary contact action.

### Phase B — Summary UI

7. Show skills with verified / self-declared labels from `verified`.
8. Show project title, role, and any other published project keys that arrive.
9. Show the evaluation aggregate, or not available when `authorized` is false / the block is absent.
10. Keep 404 copy. Do not disclose whether a hidden id exists.
11. Keep COMP-07 side actions; do not rebuild notes or contact.

### Phase C — Comparison contract and UI

12. Keep `POST /api/v1/talent/compare` with `student_ids`.
13. Keep reading live `students`, the skills matrix, and `unavailable`.
14. Same rows for every candidate. Missing cells say no evidence.
15. Do not invent project or evaluation limitations on the live compare payload.
16. Use `max_level` in skill cells when present.
17. Show `evidence_period` only when the payload includes it.
18. Keep the human-review notice and the hidden-candidate count.

### Phase D — Tests and live check

19. Unit-test the OpenAPI profile shape and the recorded live compare shape.
20. Keep existing preview tests green.
21. Manual: company login → open a search card → `/company/talent/:id`, then compare two candidates. Check 404 on a hidden/unknown id, Arabic RTL, and the human-review notice. Record live profile keys in this plan if they differ from OpenAPI.

Starting implementation is possible for the published profile path, OpenAPI profile fields, and the already-recorded live compare shape. Project verification/contribution and per-project evaluation summaries wait for a live company profile or an OpenAPI update.

---

## 8. High-level flow

```mermaid
flowchart LR
  search[TalentSearch]
  summary[CandidateSummary]
  compare[TalentCompare]
  apiMod[talentApi]
  profile[GET_talent_student]
  compareApi[POST_talent_compare]
  laravel[Laravel_api_v1]

  search --> summary
  search --> compare
  summary --> compare
  summary --> apiMod
  compare --> apiMod
  apiMod --> profile
  apiMod --> compareApi
  profile --> laravel
  compareApi --> laravel
```

Save, notes, and contact stay on their existing US-COMP-07 calls.

---

## 9. Routing map

| Path | Auth | View |
| --- | --- | --- |
| `/company/talent` | existing | Talent Search (US-COMP-05) |
| `/company/talent/:id` | `RequireCompanyAuth` | Candidate evidence summary (this story) |
| `/company/talent/compare?ids=` | `RequireCompanyAuth` | Side-by-side comparison (this story) |
| `/company/talent/lists` | existing | Lists (US-COMP-07) |

---

## 10. Dependencies and out of scope

### Depends on

- US-COMP-05 search results and compare selection.
- US-COMP-08 visibility / consent, re-checked by the backend on every profile or compare request.
- Approved organization and company-admin gate on the talent routes.
- Existing summary and compare screens, company i18n, and talent cache rules.

### Out of scope

- US-COMP-05 search filters and ranking.
- US-COMP-07 lists, notes, contact, funnel, except keeping the summary entry points.
- Admin verification screens (US-ADM-01).
- Inventing `/talent/candidates/{id}/summary`.
- Inventing project verification, contribution text, or per-project evaluation summaries.
- New npm dependencies.

---

## 11. Definition of done (frontend)

- [ ] `/company/talent/:id` loads through `GET /api/v1/talent/{student}`.
- [ ] Summary renders OpenAPI `skills`, `projects`, and `evaluation` without assuming the preview mock shape.
- [ ] Verified and unverified skills are labeled. A project with no verification key is not labeled self-declared.
- [ ] Project role is shown when `role` is present. Contribution is shown only when that key arrives.
- [ ] Invisible / unknown candidates stay a 404 “not available” state.
- [ ] `/company/talent/compare` posts `student_ids` and renders the live `students` / `skills` / `unavailable` shape.
- [ ] Comparison uses the same fields for every candidate and marks missing cells.
- [ ] Hidden compare candidates are counted, not named.
- [ ] Human-review notice is shown.
- [ ] EN/AR and RTL.
- [ ] Vitest covers the published profile shape and the recorded live compare shape.
- [ ] No new npm dependencies.

---

## 12. OpenAPI confirmation result

Checked against the published SkillSpan OpenAPI on 23 Dec 2026.

1. `GET /api/v1/talent/{student}` — **confirmed**. 404 when the student is not visible.
2. `GET /api/v1/talent/candidates/{id}/summary` — **not in OpenAPI**. Do not call.
3. Profile `skills` uses `TalentSkill`. Profile `projects[]` publishes `role`, not `team_role` / `contribution` / `verification_state`.
4. Profile evaluations are the aggregate `evaluation` object, not `evaluations[]`.
5. Profile publishes `contactable`, not `contact_allowed`.
6. `POST /api/v1/talent/compare` — **confirmed**. Request requires `student_ids`. Response `data` is an **open object**.
7. A previously recorded live compare 200 used `students`, `skills` matrix, and `unavailable`. That live body is the compare mapping source until a newer company payload differs.
8. Compare max is unpublished (OQ-50). Current UI limit 4 stays.
9. Existing summary, compare, routes, selection, i18n, and preview tests already cover most of both screens. The implementation work is contract alignment, not two new pages.
10. Company live profile body was **unseen** in this planning pass.
