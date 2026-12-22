# Plan: US-REC-02 — Explainable Recommendations: Projects, Resources, Assessments & Roles

**Story:** US-REC-02 (Sprint 6)  
**Source:** [docs/sprint-6.md](./sprint-6.md) §6  
**Contract source:** SkillSpan OpenAPI at `https://skillspan.alwaysdata.net/api/documentation` (`/docs?api-docs.json`), read from the signed-in docs session on 22 Dec 2026.  
**Scope:** Frontend only  
**Status:** Implementation plan. No application code in this document.

OpenAPI is the published contract. Where OpenAPI and the live payload disagree, this plan records both and the frontend must read the live payload. Do not invent field names, event enums, or routes that neither source confirms. Swagger **Example Value** entries are placeholders.

OpenAPI `servers.url` is `/api`, so documented `/v1/...` paths are called as `/api/v1/...`.

---

## 1. Goal and acceptance criteria

### Goal

As a student, see recommended projects, learning resources, assessments, and career roles with a clear reason for each, so I understand why it was suggested, what limits the match, and what to do next.

### Acceptance criteria (frontend ownership)

| ID | Criterion | Frontend responsibility |
| --- | --- | --- |
| AC-01 | View recommendations for projects, resources, assessments, and roles | New Recommendations page with four tabs. Call `GET /api/v1/recommendations?type=`. |
| AC-02 | Every recommendation shows reasons and limiting factors | Card reads the typed list fields that are present. |
| AC-03 | Project recommendations show unmet requirements and expected growth | Why this? panel reads the explanation payload. |
| AC-04 | Resource recommendations show type, level, effort, target skill, and reason | Render those keys only when the item includes them. |
| AC-05 | Score components, algorithm version, and calculation time (TC-14) | Card and/or Why this? panel. Labels required (AC-10). |
| AC-06 | Ineligible projects are never ranked | Backend filters. FE does not invent a rank, and hides a rank if `eligible` is false. |
| AC-07 | Unavailable or expired items are not actionable | Disable the open action when `actionable` is false or `expires_at` is in the past. |
| AC-08 | Empty result shows limiting reasons and next actions (TC-08) | Typed empty 200 includes `limiting_reasons` and `next_actions`. |
| AC-09 | Service failure shows a safe unavailable state | Error/unavailable UI. No catalog fallback and no invented cards. |
| AC-10 | Score displays have text labels, not color alone | Component name + numeric score/weight/contribution. |
| AC-11 | Role suggestions do not change the career goal without the student | Open `/career-roles` (or the existing role detail). Goal change stays on the existing Career Goal control. |

---

## 2. What already exists

Inspected: `src/api.js`, `src/components/dashboard/Dashboard.jsx`, `src/components/learner/LearnerWorkspace.jsx`, `src/components/learner/ProjectsView.jsx`, `src/components/learner/ProjectDetailsView.jsx`, `src/utils/projectMapping.js`, `src/cache/cacheConfig.js`, `src/App.jsx`, `src/navRoutes.js`.

### Ready (reuse, do not rebuild)

| Piece | What it does today |
| --- | --- |
| `getRecommendations({ page, perPage })` | `GET /api/v1/recommendations` with `page` / `per_page` only. No `type`. |
| `submitRecommendationFeedback(id, payload)` | `POST /api/v1/recommendations/{id}/feedback` with `{ event_type }` (`save` / `hide` / `decline`). This is US-MATCH-02 / US-REC-03, not this story’s explanation UI. |
| `matchProject(projectId)` | `POST /api/v1/projects/{id}/match`. Projects “Check match” uses this. |
| Dashboard Recommended Projects | Loads `getRecommendations({ page: 1, perPage: 6 })`. Renders up to 3 rows from `r.project` when `!r.access_revoked`, with `r.score`. |
| Learner workspace load | Also calls `getRecommendations({ page: 1, perPage: 15 })` and stores the list in state. |
| Project details | Loads the same untyped list to find `recommendation_id` for Save / Hide / Not relevant. |
| Cache | `GET /api/v1/recommendations` is cached (`transport: true`, tag `recommendations`). Mutations under `/api/v1/recommendations/` already invalidate that tag. |
| Workflows already in the app | `/projects` + project details/apply, `/career-roles` + career-goal control, `/skill-matrix?tab=assessment`, `/career-journey`, `GET /api/v1/projects/{id}`, `GET /api/v1/career-roles/{id}`, `GET /api/v1/roadmap-actions/{id}/resources`. |
| Copy already present | Projects i18n has “Why this project”, match/empty/error strings. Career Journey has “Why this is next / matters / action”. Assistant can explain project recommendations. |

### Missing for US-REC-02

| Gap | Evidence |
| --- | --- |
| No Recommendations page, route, or nav key | `App.jsx` and `NAV_ROUTES` have no `/recommendations`. Sidebar has no Recommendations item. |
| No `type` query on the client helper | OpenAPI documents `type=project\|resource\|assessment\|role`. Current helper never sends it. |
| No explanation call | OpenAPI and live both have `GET /api/v1/recommendations/{recommendation}/explanation`. `api.js` has no helper. |
| No typed card / Why this? panel | Dashboard shows title, company, duration, match %. It does not show limiting factors, score components, version, or calculated time. |
| Workspace recommendations unused | `LearnerWorkspace` stores `recommendations` and never passes them to `ProjectsView`. `withRecommendations()` is only used in its unit test. |
| Projects page does not list stored recommendations | `ProjectsView` reads `is_recommended` from the project object. `GET /api/v1/projects` schema does not publish that flag. Match score comes from Check match. |
| Dashboard invents cards when the list is empty | If recommendations are empty, Dashboard maps the first 3 catalog projects into Recommended Projects. That conflicts with AC-09 / BR-12. |
| Untyped list is empty for the current student | Live `GET /api/v1/recommendations?page=1&per_page=5` on 22 Dec 2026 returned `data: []`, `meta.total: 0`. Typed `type=role` returned 4 cards. The new page must use `type`. |
| No empty-state reasons on current screens | Typed empty responses include `limiting_reasons` and `next_actions`. Current UI only says “No project recommendations yet.” |
| No events helper | Story frontend task asks to send view/open events. OpenAPI has `POST /api/v1/recommendations/{recommendation}/events`. `event_type` enum is not published. |
| No recommendations CSS/i18n module | New page needs EN/AR strings and local CSS. Do not add Tailwind classes on this learner surface. |

Save / hide / decline, saved list, hidden list, rating, and reports stay out of this story (US-REC-03), except the new page must not break the existing project-details feedback buttons.

---

## 3. Stack and architecture constraints

Stick to the existing app. **Do not add libraries.**

| Layer | Existing choice |
| --- | --- |
| UI | React 19, JSX, Vite 8 |
| Routing | React Router 7, `RequireAuth`, `WorkspacePage` + `LearnerWorkspace` |
| HTTP | `fetch` via `src/api.js`. Prefer a feature module that calls `companyRequest` + keeps the full envelope. |
| Session | `withAuth: true`, cookies, existing 401 session-expired flow |
| Cache | `src/cache/cacheConfig.js` |
| Styling | Learner shell (`app-shell.ls`, `learner-workspace.css`). New `recommendations.css`. No Tailwind on this page. |
| i18n | `useI18n()` and/or `L()`; every new string in `en` and `ar` |
| Tests | Vitest + Testing Library beside the feature |

React talks only to Laravel `/api/v1`. Do not call FastAPI. Do not use `POST /api/v1/intelligence/project-recommendations` — that path is in the sprint draft and is **not** in the published OpenAPI.

---

## 4. API contracts

### 4.1 List — confirmed

```
GET /api/v1/recommendations
```

OpenAPI query:

| Param | Required | Notes |
| --- | --- | --- |
| `type` | no | Enum: `project`, `resource`, `assessment`, `role`. Omit for the legacy project response. |
| `page` | no | integer, minimum 1 |
| `per_page` | no | default 15, max 100 |

OpenAPI description: without `type`, legacy stored project recommendation shape. With `type`, Sprint 6 typed cards (rank, eligibility, explanation factors, target item IDs). Each learner sees only their own rows.

OpenAPI 200 schema (legacy envelope):

```json
{
  "success": true,
  "message": "Project recommendations retrieved successfully.",
  "data": [ Recommendation ],
  "meta": { "current_page": 1, "last_page": 3, "per_page": 15, "total": 42 },
  "request_id": "…"
}
```

OpenAPI `Recommendation` properties: `id`, `type`, `project_id`, `access_revoked`, `project`, `score`, `eligibility_state`, `matching_state`, `reasons`, `limiting_factors`, `factors`, `weighted_contributions`, `skill_results`, `algorithm_version`, `configuration_version`, `project_version`, `generated_at`. Nested objects other than `project` → `Project` are open (`additionalProperties`).

OpenAPI errors on this GET: **401** only. Live invalid `type=foo` returned **422** `{ "message": "The selected type is invalid.", "errors": { "type": ["The selected type is invalid."] } }`.

**Live typed envelope (22 Dec 2026, student session)** — keep the raw body; `unwrapApiData()` returns only `data` and would drop the empty-state fields:

```json
{
  "data": [],
  "meta": { "current_page": 1, "last_page": 1, "total": 0, "per_page": 5 },
  "limiting_reasons": ["No eligible recommendations are available for this category."],
  "next_actions": ["Review your career roadmap and complete skill evidence."]
}
```

That empty typed shape was returned for `project`, `resource`, and `assessment`. `type=role` returned 4 items. `limiting_reasons` / `next_actions` are **live fields**. They are not in the OpenAPI 200 schema.

**Live typed role card keys** (do not assume project/resource/assessment cards were seen; those lists were empty):

`id`, `item_id`, `project_id`, `career_role_id`, `type`, `title`, `reason`, `limiting_factors`, `score_components`, `rank`, `eligible`, `actionable`, `status`, `saved`, `algorithm_version`, `config_version`, `generated_at`, `expires_at`, `assessment_type`, `resource_type`, `level`, `estimated_effort`, `action_url`, `target_skill`, `rating_options`.

Live `limiting_factors` on the card: string array.  
Live `score_components`: object keyed by `skill_match`, `career_relevance`, `interest_match`, `level_fit`, `availability_fit`. Each value: `score`, `weight`, `contribution`, `applicable`.  
Live role card did **not** include OpenAPI `score` or `reasons`. Render `reason` when present; do not invent `score` from component contributions.

`saved` and `rating_options` belong to US-REC-03. The US-REC-02 page may ignore them.

**FE list rules**

- New page always sends `type`.
- Keep `getRecommendations` untyped for Dashboard / Project details until those callers are migrated on purpose.
- Treat `data: []` as empty, not error.
- Pagination uses `meta.last_page` when present.
- 401 → existing session flow. 422 → show the server message. Network / timeout / 5xx → unavailable + retry. Do not invent cards.

OpenAPI does not document 503 on this GET. Project match documents 503 `INTELLIGENCE_NOT_CONFIGURED`; that code was not observed on the recommendations list. If a later live list returns a dedicated unavailable status, map that status. Until then, any failed list load is the unavailable state.

### 4.2 Explanation — confirmed path, schema incomplete

```
GET /api/v1/recommendations/{recommendation}/explanation
```

OpenAPI path param `recommendation` is a **string**. Documented errors: 401, 403, 404.

OpenAPI 200 `data` properties: `matched_skills` (string), `gaps` (string), `goal_relevance` (string), `limiting_factors` (string), `score_components` (string), `unmet_requirements` (string), `expected_growth` (object), `algorithm_version`, `config_version`, `calculated_at`, `configuration` (string).

**Live 200 for recommendation `11` (role)** used different types. Render the live types:

| Key | Live type |
| --- | --- |
| `matched_skills` | array (empty on this role) |
| `gaps` | array of `{ skill_id, skill_name, learner_level, required_level, gap, is_critical }` |
| `goal_relevance` | `null` on this role |
| `limiting_factors` | string array |
| `score_components` | same object shape as the card |
| `unmet_requirements` | array (empty on this role) |
| `expected_growth` | array (empty on this role) |
| `algorithm_version` | string |
| `config_version` | string |
| `calculated_at` | ISO datetime |
| `configuration` | object: `algorithm_version`, `configuration_version`, `weights`, `optional_factor_fallback_score`, `diversity`, `limit`, `minimum_score` |

Show `unmet_requirements` and `expected_growth` when the arrays/objects are non-empty. On this role they were empty; that is valid.

List cards already carry `algorithm_version`, `config_version`, `generated_at`, and `score_components`. Why this? still loads the explanation endpoint for matched skills, gaps, goal relevance, unmet requirements, and expected growth.

### 4.3 Project stored recommendation — confirmed, not required for the new page

```
GET /api/v1/projects/{project}/recommendation
```

OpenAPI 200 `data`: `project_id`, `score`, `reasons`, `limiting_factors`, `algorithm_version`, `configuration_version`. 404 codes: `PROJECT_NOT_FOUND` or `RECOMMENDATION_NOT_FOUND`.

Use only if a later project-detail explanation needs the stored project row. The Recommendations page uses the typed list + explanation.

### 4.4 Events — path confirmed, enum not published

```
POST /api/v1/recommendations/{recommendation}/events
```

OpenAPI required body: `event_type`, `version`, `idempotency_key`, `timestamp`. Optional: `reason`, `rating`. 201 `data` is an open object. Errors: 401, 403, 404, 422.

`event_type` has **no enum**. Live cards have `algorithm_version` and `config_version`, not a field named `version`. Do not POST events until backend confirms the `event_type` values and which version string to send. Mark `TODO(api)`. Opening a recommendation still navigates to the normal workflow.

### 4.5 Out of this story (exist in OpenAPI)

| Path | Why listed |
| --- | --- |
| `POST /api/v1/recommendations/{recommendation}/feedback` | Already used by project details. US-REC-03. |
| `GET /api/v1/recommendations/saved` | US-REC-03. OpenAPI `data` is an open object. |
| `GET /api/v1/recommendations/hidden` | US-REC-03. OpenAPI `data` is an open object. |
| `POST /api/v1/recommendations/{recommendation}/reports` | US-REC-03. |
| `POST /api/v1/projects/{project}/match` | Existing Check match. Not the recommendations list. |

### 4.6 OpenAPI gaps (do not invent)

- Typed list item schema (OpenAPI still refs legacy `Recommendation`)
- Empty-state keys `limiting_reasons`, `next_actions` (live only)
- Explanation field types (OpenAPI strings vs live arrays/objects)
- `event_type` enum and the events `version` source
- Dedicated list unavailable status / 503 on `GET /recommendations`
- Alternative-item field when a resource or project is unavailable (story asks for an alternative; neither OpenAPI nor the live role/empty payloads published one)
- Learner resource detail route (app has `GET /api/v1/roadmap-actions/{action}/resources`, and Career Journey currently says a learning-resource workflow is not finished)
- Target ids for project / resource / assessment cards (role cards used `item_id` and `career_role_id`; `project_id` was null on those role rows)

When a project/resource/assessment card arrives, map only keys that are actually present.

---

## 5. UI states

Each tab loads independently.

| State | When | UI |
| --- | --- | --- |
| Loading | First fetch for that tab, no cached typed answer | Tab skeleton or “Loading recommendations…” . Other tabs stay usable. |
| Ready | 200 and `data.length > 0` | Cards in `rank` order when `rank` exists. |
| Empty | 200 and `data` is `[]` | Show `limiting_reasons` and `next_actions` from the same response. Link next actions to `/career-journey` when the text is the roadmap hint. Do not fill the list from `GET /projects`. |
| Unavailable | Network error, timeout, 5xx, or a confirmed intelligence-unavailable code | Safe message, Retry. No invented recommendations. |
| Error | 422 or other 4xx except 401 | Server `message`, Retry. |
| Explanation loading | Why this? opened | Panel loading text. Card stays visible. |
| Explanation error | Explanation 403/404/5xx | Panel error + Retry. Card stays visible. |
| Not actionable | `actionable === false`, or `expires_at` is in the past, or `access_revoked === true` | Show the item as not actionable. Open/apply controls disabled. |
| Role open | Student opens a role card | Navigate to career roles. Do not call `updateProfile` / `selectCareerGoal`. |

Score bars, if used, always sit next to the component label and numeric values. `applicable: false` is written as text.

RTL: `dir` from preferences; logical CSS; Arabic strings.

---

## 6. Files

### Create

| File | Role |
| --- | --- |
| `src/components/learner/recommendationsApi.js` | Endpoint constants, typed list (full envelope), explanation GET. Later events POST only after `TODO(api)` is closed. |
| `src/components/learner/RecommendationsView.jsx` | Page, four tabs, cards, Why this? panel, empty/loading/unavailable. |
| `src/components/learner/recommendations.css` | Page, tabs, cards, score labels, panel. Logical properties. |
| `src/i18n/ui/recommendations.js` | EN/AR phrases if the page uses `L()`. Otherwise add `rec.*` keys in `messages.js`. Either way both languages. |
| `src/components/learner/__tests__/recommendationsApi.test.js` | Paths, `type` query, envelope kept, explanation path. |
| `src/components/learner/__tests__/RecommendationsView.test.jsx` | Tabs, card fields, empty reasons, error/retry, not-actionable, role open does not change goal. |

### Modify

| File | Change |
| --- | --- |
| `src/api.js` | Keep existing `getRecommendations` for current callers. New page uses `recommendationsApi.js`. |
| `src/cache/cacheConfig.js` | Cache `GET /recommendations/{id}/explanation`. Typed list already matches `/api/v1/recommendations` after the query is stripped; include `type` in the cache key (existing `apiKey` already keeps the query string). |
| `src/navRoutes.js` | `recommendations: '/recommendations'` |
| `src/App.jsx` | `RequireAuth` + `WorkspacePage view="recommendations"` |
| `src/components/learner/LearnerWorkspace.jsx` | Mount `RecommendationsView` for that view. |
| `src/components/dashboard/Dashboard.jsx` | “Browse all” / empty CTA opens Recommendations. Stop filling Recommended Projects from the catalog when the recommendations list is empty. |
| `src/components/dashboard/AppLayout.jsx` | Sidebar item labeled **Recommendations** (`nav.recommendations`). Product decision: the learner asked for this button. |
| `src/components/learner/CareerJourneyView.jsx` | Entry link to Recommendations. |
| `src/i18n/messages.js` | Nav/dashboard/journey strings in `en` and `ar` if those shells use `t()`. |

### Do not treat as the US-REC-02 solution

| File | Note |
| --- | --- |
| `src/components/dashboard/ProjectsView.jsx` | Older dashboard projects mock. Learner projects live in `src/components/learner/ProjectsView.jsx`. |
| `src/components/learner/TalentDiscoveryView.jsx` | Unrelated prototype. |
| `src/components/learner/ProjectDetailsView.jsx` | Keep Save / Hide / Not relevant. Do not move US-REC-03 onto the new page in this story. |
| `src/utils/projectMapping.js` | Keep for project cards if a later change merges stored project recommendations. Not the typed four-tab page. |

---

## 7. Implementation tasks (ordered)

### Phase A — API module and cache

1. Add `recommendationsApi.js`:
   - `GET /api/v1/recommendations?type=&page=&per_page=`
   - `GET /api/v1/recommendations/{id}/explanation`
   - Return the typed list envelope (`data`, `meta`, `limiting_reasons`, `next_actions`) without dropping sibling keys.
   - Map only keys listed in §4. Leave unknown keys on `raw`.
2. Do not add the events POST yet (`TODO(api)`).
3. Cache rule for the explanation GET, tag `recommendations`.

### Phase B — Recommendations page

4. Route `/recommendations` inside the learner shell. Add the sidebar button **Recommendations**.
5. Tabs: Projects, Resources, Assessments, Roles. Default tab: Projects.
6. Card: title, rank if `eligible !== false`, `reason`, `limiting_factors`, labeled `score_components`, `algorithm_version`, time (`generated_at` on the card). Resource keys when non-null: `resource_type`, `level`, `estimated_effort`, `target_skill`.
7. Why this? loads explanation and shows matched skills, gaps, goal relevance, limiting factors, score components, versions, `calculated_at`. For projects, show unmet requirements and expected growth when present.
8. Empty / loading / unavailable / error / not-actionable as §5.
9. EN/AR + RTL.

### Phase C — Workflows and entry points

10. Actionable project card with `project_id` opens existing project details (`/projects` flow). Applying stays on that screen.
11. Actionable role card opens career roles. Goal changes only through the existing Career Goal control.
12. Actionable assessment card opens `/skill-matrix?tab=assessment` unless a confirmed assessment id route exists.
13. Actionable resource card: if `action_url` is a safe `http(s)` URL, open it through the existing safe-URL helper. Otherwise show the card as not actionable until a learner resource route is confirmed. Do not invent a page.
14. Dashboard and Career Journey link to `/recommendations`. Dashboard empty recommendations stay empty.

### Phase D — Tests and live check

15. API tests: typed query string, envelope fields, explanation path.
16. UI tests: loading, empty with reasons, error/retry, unavailable, Why this?, not-actionable, role open does not change goal.
17. Manual: four tabs against staging; Arabic RTL; dashboard entry.
18. Events stay unsent until `event_type` and `version` are confirmed.

---

## 8. High-level flow

```mermaid
flowchart LR
  dash[Dashboard_or_CareerJourney]
  page[RecommendationsView]
  apiMod[recommendationsApi]
  laravel[Laravel_api_v1]
  why[Explanation_panel]
  projectWf[Project_details]
  roleWf[Career_roles]
  assessWf[Skill_matrix_assessment]

  dash --> page
  page --> apiMod
  apiMod --> laravel
  page --> why
  why --> apiMod
  page --> projectWf
  page --> roleWf
  page --> assessWf
```

---

## 9. Routing map (target)

| Path | Auth | View |
| --- | --- | --- |
| `/recommendations` | `RequireAuth` | `RecommendationsView` in learner shell; sidebar **Recommendations** |
| `/dashboard` | existing | Entry + Recommended Projects, no catalog fallback |
| `/career-journey` | existing | Entry link |
| `/projects` | existing | Project open/apply workflow |
| `/career-roles` | existing | Role open; goal change stays explicit |
| `/skill-matrix?tab=assessment` | existing | Assessment workflow |

---

## 10. Dependencies and out of scope

### Depends on

- US-REC-04 ranking payload (typed list and explanation are already answering on staging).
- US-INT-01 / US-MATCH-01 stored project recommendations for the legacy dashboard list.
- Existing project, career-role, assessment, and career-journey screens.

### Out of scope

- US-REC-03 save, hide, decline, rating, report, saved/hidden lists.
- US-REC-04 pipeline, diversity, suppression.
- Company or admin recommendation governance (US-REC-05).
- Rebuilding Projects Check match.
- Calling FastAPI or unpublished intelligence recommendation POSTs.

---

## 11. Definition of done (frontend)

- [ ] Recommendations page with Projects, Resources, Assessments, and Roles tabs, using `GET /api/v1/recommendations?type=`.
- [ ] Cards show reason and limiting factors from the live typed payload.
- [ ] Why this? uses `GET /api/v1/recommendations/{id}/explanation` and shows versions and calculation time.
- [ ] Empty tabs show `limiting_reasons` and `next_actions`.
- [ ] Failed loads show unavailable/error + retry, with no invented items.
- [ ] Not-actionable items cannot be opened as if available.
- [ ] Role suggestions do not change the career goal by themselves.
- [ ] Sidebar button **Recommendations** opens `/recommendations`.
- [ ] Dashboard / Career Journey can open the page.
- [ ] EN/AR and RTL verified.
- [ ] Vitest covers API envelope and the main UI states.
- [ ] No new npm dependencies.
- [ ] Events POST remains `TODO(api)` until the enum and version field are confirmed.

---

## 12. OpenAPI confirmation result

Checked against the published SkillSpan OpenAPI and one live student session:

1. `GET /api/v1/recommendations` — **confirmed**. Query `type` enum **confirmed**.
2. `GET /api/v1/recommendations/{recommendation}/explanation` — **confirmed**.
3. `GET /api/v1/projects/{project}/recommendation` — **confirmed**, optional for this page.
4. `POST /api/v1/recommendations/{recommendation}/events` — **path confirmed**. `event_type` enum — **not published**.
5. Sprint draft `POST /api/v1/intelligence/project-recommendations` — **not in OpenAPI**.
6. Typed list item fields and empty-state keys — **live**, not fully published in OpenAPI.
7. Explanation value types — **live payload differs** from the OpenAPI string types.
8. Current student live lists: legacy untyped **empty**; typed project/resource/assessment **empty with reasons**; typed role **4 cards**.
