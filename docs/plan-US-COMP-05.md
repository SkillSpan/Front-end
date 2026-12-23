# Plan: US-COMP-05 — Consent-Aware Talent Search & Candidate Ranking

**Story:** US-COMP-05 (Sprint 6)  
**Source:** [docs/sprint-6.md](./sprint-6.md) §8  
**Contract source:** SkillSpan OpenAPI at `https://skillspan.alwaysdata.net/api/documentation` (`/docs?api-docs.json`), read from the signed-in docs session on 22 Dec 2026.  
**Scope:** Frontend only  
**Status:** Implementation plan. No application code in this document.

OpenAPI is the published contract. Where OpenAPI and a live company payload disagree, this plan records both and the frontend must read the live payload. Do not invent field names, filter query keys, ranking-factor keys, or routes that neither source confirms. Swagger **Example Value** entries are placeholders.

OpenAPI `servers.url` is `/api`, so documented `/v1/...` paths are called as `/api/v1/...`.

The sprint API section names `GET /api/v1/talent/search`. That path is **not** in OpenAPI. Live `GET /api/v1/talent/search` on 22 Dec 2026 returned **404**. The published search path is `GET /api/v1/talent`.

US-COMP-06 (candidate summary / compare) and US-COMP-07 (lists / notes / contact) already have screens that start from this page. This story keeps those entry points and does not rebuild them.

---

## 1. Goal and acceptance criteria

### Goal

As an authorized company representative, search consented candidates with job-relevant filters and see them ranked by demonstrated evidence with a clear rationale, so talent is found from verified capability rather than self-declared qualifications alone.

### Acceptance criteria (frontend ownership)

| ID | Criterion | Frontend responsibility |
| --- | --- | --- |
| AC-01 | Authorized representatives of a verified organization can open Talent Search | Existing `/company/talent`. OpenAPI: auth + active account + approved organization + `company_admin`. 403 `COMPANY_ADMIN_ONLY` when the caller is not a company admin. |
| AC-02 | Filter by role, verified skills, readiness band, project experience, location, language, and availability | Published query params today: `search`, `career_role`, `min_readiness`, `sort`, `project_id`, `page`, `per_page`. Skills / location / language / availability / project-experience filters are **not** published. Do not send unpublished query keys. |
| AC-03 | Non-consented and inaccessible candidates are excluded | Backend. FE renders only returned rows and does not invent a hidden-candidate count. |
| AC-04 | Private items are not returned | Backend. FE shows only keys that are present. |
| AC-05 | Results ranked by job-relevant evidence and configured criteria | FE does not re-rank locally. Use server order. Prefer published `rank` when present. |
| AC-06 | Protected attributes do not reduce rank | Backend / data-science. FE does not add location, education, or language as ranking inputs. |
| AC-07 | Ranking rationale for every ranked candidate | Render `rationale` when the row includes it. Inner keys are an open object in OpenAPI. Map only keys that arrive. |
| AC-08 | Identical input and configuration return the same ranking | FE sends the same query for the same filters and does not shuffle results. |
| AC-09 | No-result searches suggest permitted filter adjustments without exposing hidden candidates | Empty state + clear the filters the user actually set. Do not invent `meta.suggestions` until a live payload shows that key. |
| AC-10 | Results are paginated | `page` / `per_page` + `meta.current_page`, `last_page`, `per_page`, `total`. |
| AC-11 | Search events are audited | Backend. FE does not post a client-side audit event. |
| AC-12 | Talent Search appears in Company Dashboard Quick Links | Already in `quickLinks.js` and the company sidebar. Keep both. |
| AC-13 | Project experience and evaluation summaries show Sprint 5 verified data; missing fields show not available | List schema does **not** publish project or evaluation summaries. Show not available on the search card. Full evidence stays on `/company/talent/:id` (US-COMP-06). |

---

## 2. What already exists

Inspected: `src/components/company/talent/TalentSearch.jsx`, `talentApi.js`, `talentUi.jsx`, `talentMock.js`, `talent.css`, `CandidateSummary.jsx`, `src/App.jsx`, `src/cache/cacheConfig.js`, `src/components/company/dashboard/quickLinks.js`, `src/components/company/workspace/CompanySidebar.jsx`, `src/components/company/projects/hooks.js`, `src/components/company/sprint4Messages.js`, `src/components/company/__tests__/TalentSearch.test.jsx`.

### Ready (reuse, do not rebuild)

| Piece | What it does today |
| --- | --- |
| `/company/talent` | Filter panel, result cards, pagination, empty / loading / error / no-permission, EN/AR. |
| `GET /api/v1/talent` | `searchTalent` sends `search`, `career_role`, `min_readiness`, `sort`, `page`, `per_page`. |
| `GET /api/v1/talent/filters` | Role dropdown and readiness-band vocabulary. |
| Quick Links + sidebar | `/company/talent` is already linked (AC-12). |
| Permission gate | `can_search_talent`. Dashboard `permissions` is an open object in OpenAPI. The key name stays `TODO(api)` until a live dashboard payload shows it. Default remains allowed when the key is absent. |
| Cache | `GET /talent` and `GET /talent/filters` already have `CACHE_RULES`. |
| Compare / save / broadcast controls | Belong to US-COMP-06 / US-COMP-07. Leave them on the search page. |
| Tests | `TalentSearch.test.jsx` covers guide query names, consent hiding in preview, rationale, empty suggestions, permission, retry, Arabic. |

### Gaps against the current OpenAPI

| Gap | Evidence |
| --- | --- |
| Sprint path `/talent/search` is unused and unpublished | OpenAPI list path is `/v1/talent`. Live `/api/v1/talent/search` → 404. Keep calling `/api/v1/talent`. |
| `career_role` is an object in OpenAPI | Schema: `{ id, slug, title }`. `normalizeCandidateRow` currently does `c.career_role \|\| ''`, so an object would not render as a title. |
| List card fields vs current UI | OpenAPI list keys: `id`, `name`, `career_role`, `specialization`, `university_name`, `career_status`, `enrollment_status`, `availability`, `preferred_work_type`, `completeness_percent`, `visibility`, `contactable`, `rank`, `match_score`, `rationale`, `readiness`, `top_skills`. Current cards also read `location`, `projects_count`, `evaluations_count`, `data_freshness` / `updated_at`, which the list schema does not publish. |
| `top_skills` shape | OpenAPI `TalentSkill`: `name`, `level`, `max_level`, `verified`, `category`, `evidence_count`. No `skill_id`. Current mapper looks for `skill_id` / `verification_state`. |
| Skill chip ceiling | UI hardcodes `/5`. OpenAPI publishes `max_level`. |
| Extra COMP-01 filters | UI already hides skills / location / language / availability unless `/talent/filters` lists values. OpenAPI filters schema only has `career_roles` and `readiness_bands`. Keep those extra filters hidden. |
| `project_id` ranking | OpenAPI: optional company-owned project id. With it, ranking is job-specific, `sort` is ignored, `match_score` and `meta.ranking_version` may be set. The search page does not send `project_id` today. |
| Server `rank` | OpenAPI publishes `rank`. The card currently numbers rows from the page index. |
| Rationale inner schema | OpenAPI type is an open object. Current UI expects `factors[{ key, weight, contribution, evidence }]`, `limitations[]`, `config_version` / `version`. Those inner keys are **unconfirmed** until a live company row arrives. |
| Live company list unseen | Docs session on 22 Dec 2026 is a learner. `GET /api/v1/talent` and `/filters` returned **403** `COMPANY_ADMIN_ONLY`. |
| `meta.suggestions` | Not in OpenAPI. Current empty state builds local “clear this filter” chips from the active query. That is allowed. Do not wait for a suggestions field. |
| `can_search_talent` | Dashboard permissions schema is open. Keep the assumed key marked `TODO(api)`. |

Preview / mock data in `talentMock.js` is not a production contract.

---

## 3. Stack and architecture constraints

Stick to the existing app. **Do not add libraries.**

| Layer | Existing choice |
| --- | --- |
| UI | React 19, JSX, Vite 8 |
| Routing | `/company/talent` under `RequireCompanyAuth` |
| HTTP | `companyRequest` / `liveCall` via `src/api.js` `fetch`. No axios. |
| Session | Company cookies, existing 401 session-expired flow |
| Cache | Existing `talent` rules in `src/cache/cacheConfig.js` |
| Styling | Company `cw-*` / `cw-tl-*` in `talent.css` and workspace CSS. No learner `ps-*`. No evidence Tailwind on this page. |
| i18n | `useCompanyI18n()` `tal.*` in `sprint4Messages.js`, both `en` and `ar` |
| Tests | Vitest + Testing Library. Existing `TalentSearch.test.jsx` |

React talks only to Laravel `/api/v1`. Do not call FastAPI. Do not treat `VITE_COMPANY_PREVIEW` mock rows as the live contract.

---

## 4. API contracts

### 4.1 Search list — confirmed path

```
GET /api/v1/talent
```

OpenAPI summary: list discoverable talent (paginated, filtered). Description: active students with current company-visible consent and the profile section enabled. Hidden sections omitted. Without `project_id`, sort by latest permitted readiness (default) or profile recency. With an owned active `project_id`, ranking uses that job and `sort` is ignored.

Auth / gate (OpenAPI): sanctum, active account, approved organization, company-admin role.

Query (OpenAPI):

| Param | Notes |
| --- | --- |
| `search` | Optional. Case-insensitive partial match on student name **or** career-role title. `maxLength` 255. |
| `career_role` | Optional slug from `GET /talent/filters`. Company cannot call learner `GET /career-roles`. |
| `min_readiness` | Optional number 0–100. Latest readiness score. |
| `sort` | Enum `readiness` \| `recent`. Default `readiness`. Unsupported value → 422. |
| `project_id` | Optional integer ≥ 1. Company-owned approved/open/selection/active project. |
| `page` | Optional, default 1, minimum 1. |
| `per_page` | Optional, default 15, min 1, max 100. Above the cap → 422. |

Current UI sends `per_page=8`. That is inside the published range. It may stay 8 unless product asks to match the OpenAPI default of 15.

200 `data[]` item keys published by OpenAPI:

`id`, `name`, `career_role` `{ id, slug, title }`, `specialization`, `university_name`, `career_status`, `enrollment_status`, `availability`, `preferred_work_type`, `completeness_percent`, `visibility`, `contactable`, `rank`, `match_score`, `rationale`, `readiness` `{ score, band }`, `top_skills[]`.

`top_skills`: at most 3, highest level first. `TalentSkill`: `name`, `level`, `max_level`, `verified`, `category`, `evidence_count`.

`meta`: `current_page`, `last_page`, `per_page`, `total`, `ranking_version` (nullable; described as present when `project_id` is supplied).

Errors: 401, 403 (`COMPANY_ADMIN_ONLY`, inactive account, or organization not approved), 422 validation.

**Not published on the list item:** `location`, `languages`, `projects`, `evaluations`, `projects_count`, `evaluations_count`, `updated_at`, `data_freshness`, email.

**Live 22 Dec 2026:** learner docs session → 403. Company list body **unseen**. When a company session returns a row, map only keys that are present.

### 4.2 Filters — confirmed path

```
GET /api/v1/talent/filters
```

200 `data`:

- `career_roles[]`: `{ id, slug, title }` — only roles that can return a result for this caller
- `readiness_bands[]`: `foundation_needed`, `developing`, `moderate_readiness`, `near_ready`, `highly_ready`

No `skills`, `locations`, `languages`, or `availability` arrays in the OpenAPI schema.

Errors: 401, 403.

### 4.3 Candidate profile — confirmed, owned by US-COMP-06

```
GET /api/v1/talent/{student}
```

Same visibility as the list. Invisible / unknown / other-tenant → **404, never 403**. COMP-05 may keep the existing “open candidate” link. Do not expand this story into the summary tabs.

OpenAPI profile keys include `skills`, `projects`, `evaluation` (`authorized`, `evaluations_count`, `overall_rating`, `criteria_scores`, `reviewed_at`). Those belong to the summary screen.

### 4.4 Unpublished for this story

| Item | Status |
| --- | --- |
| `GET /api/v1/talent/search` | Sprint draft name. Not in OpenAPI. Live 404. Do not call. |
| Query `skills`, `location`, `language`, `availability`, project-experience | Not in OpenAPI list parameters. Do not send. |
| `meta.suggestions` | Not in OpenAPI. |
| Rationale factor keys | Open object. Do not invent keys. |
| Dashboard permission key `can_search_talent` | Open object. `TODO(api)`. |
| Freshness timestamp on the list row | Not in the list schema. |

Related paths that exist and are **out of this story’s write scope**: `/talent/compare`, `/talent/lists*`, `/talent/candidates/{student}/notes`, `/contact`, `/contact-all`, `/funnel`.

### 4.5 FE rules

- Call `GET /api/v1/talent`, never `/talent/search`.
- Send only published query params.
- Read `career_role.title` when `career_role` is an object; if a live row still sends a string, show that string.
- Prefer server `rank` when it is a finite number; otherwise keep the current page-index number.
- Show `match_score` only when the key is present.
- Show `availability` when present.
- Project / evaluation / freshness: if the list row has no such key, show not available. Do not copy those values from the mock.
- Rationale: if `rationale` is null or absent, hide “Why this rank”. If present, render only recognized present keys; leave unknown shapes unparsed rather than inventing factors.
- 403: permission / organization message from the server. 422: server `message`. 401: existing session flow.
- Consent filtering stays on the backend. Empty results never mention hidden people.

---

## 5. UI states

| State | When | UI |
| --- | --- | --- |
| No permission | `can_search_talent` false, or live 403 | Existing no-permission / `PageFailure` |
| Loading | First fetch | Existing skeleton |
| Ready | 200 and rows | Cards in server order |
| Empty, no filters | 200 and `data` `[]` | Existing “nobody shared a profile” copy |
| Empty, filters on | 200 and `data` `[]` | Empty copy + clear-filter chips for filters the user set |
| Error / unavailable | 4xx other than 401, or 5xx / network | Server message, Retry |
| Rationale closed / open | Row has `rationale` | Existing Why this rank panel |
| Missing AC-13 fields | List row has no project / evaluation / freshness keys | Not available, not a fake zero unless the key is present and is 0 |

RTL: company `[dir='rtl'] .cw` already exists. New strings go in `sprint4Messages.js` `en` and `ar`.

---

## 6. Files

### Create

None required. The search page, API module, and tests already exist.

Optional later: a focused normalizer test if `TalentSearch.test.jsx` stays preview-only.

### Modify

| File | Change |
| --- | --- |
| `src/components/company/talent/talentApi.js` | Map OpenAPI `career_role` object; map `TalentSkill.max_level`; keep unpublished extra query keys unsent; pass `project_id` only after the UI has a confirmed project picker; keep `TODO(api)` on unpublished keys. |
| `src/components/company/talent/TalentSearch.jsx` | Show published list fields; not-available for missing project / evaluation / freshness; prefer server `rank`; optional `project_id` control only from the existing company projects list if that list GET is already available to this session. |
| `src/components/company/talent/talentUi.jsx` | Use `max_level` when present. |
| `src/components/company/sprint4Messages.js` | Any new labels in `en` and `ar`, including not-available. |
| `src/components/company/__tests__/TalentSearch.test.jsx` | Live-shaped row: `career_role` object, `TalentSkill`, missing freshness. Keep preview tests. |
| `src/components/company/dashboard/quickLinks.js` | No route change. Leave `can_search_talent` `TODO(api)`. |

### Do not treat as the US-COMP-05 solution

| File | Note |
| --- | --- |
| `TalentCompare.jsx` / `CandidateSummary.jsx` | US-COMP-06 |
| `TalentLists.jsx` | US-COMP-07 |
| Learner `/talent` (`TalentDiscoveryView`) | Unrelated prototype |
| `talentMock.js` | Preview only |
| `GET /api/v1/talent/search` | Unpublished; live 404 |

---

## 7. Implementation tasks (ordered)

### Phase A — Align the list contract

1. Keep `GET /api/v1/talent` and `GET /api/v1/talent/filters`.
2. Normalize `career_role` as object or string.
3. Normalize `top_skills` from `TalentSkill` (`name`, `level`, `max_level`, `verified`).
4. Stop treating unpublished list keys (`location`, counts, freshness) as required. Show not available when absent.
5. Prefer published `rank`. Show `availability` and `match_score` when present.

### Phase B — Filters that OpenAPI actually accepts

6. Keep role, min readiness, name/role search, and sort.
7. Keep extra COMP-01 filters hidden while `/talent/filters` does not list their values.
8. Do not send `skills`, `location`, `language`, or `availability`.
9. Add an optional project control for `project_id` only if the company projects list already available to this session can supply owned project ids. When `project_id` is set, do not pretend `sort` still applies.

### Phase C — Rationale, empty, permission

10. Render rationale only from keys present on the live/OpenAPI row.
11. Keep local clear-filter suggestions. Do not invent hidden-candidate counts.
12. Keep 403 / no-permission handling. Do not hardcode a new permission name.

### Phase D — Tests and live check

13. Unit-test the OpenAPI row shape.
14. Keep existing preview tests green.
15. Manual: company login → `/company/talent`, filters, empty, pagination, rationale, Quick Link, Arabic RTL. Record the live row keys in this plan if they differ from OpenAPI.

Starting implementation is possible for the published list, filters, pagination, and card mapping. Extra COMP-01 filters and rationale inner keys wait for a company live payload or an OpenAPI update.

---

## 8. High-level flow

```mermaid
flowchart LR
  dash[Company dashboard Quick Links]
  page[TalentSearch]
  apiMod[talentApi]
  list[GET_talent]
  filters[GET_talent_filters]
  laravel[Laravel_api_v1]

  dash --> page
  page --> apiMod
  apiMod --> list
  apiMod --> filters
  list --> laravel
  filters --> laravel
```

Compare, lists, and contact stay on their existing US-COMP-06 / US-COMP-07 calls.

---

## 9. Routing map

| Path | Auth | View |
| --- | --- | --- |
| `/company/talent` | `RequireCompanyAuth` | Talent Search (this story) |
| `/company/dashboard` | existing | Quick Link already present |
| `/company/talent/:id` | existing | Candidate summary (US-COMP-06) |
| `/company/talent/compare` | existing | Compare (US-COMP-06) |
| `/company/talent/lists` | existing | Lists (US-COMP-07) |

---

## 10. Dependencies and out of scope

### Depends on

- US-COMP-08 visibility / consent, enforced by the backend before ranking.
- Approved organization and company-admin gate on the talent routes.
- Existing `/company/talent` page and company i18n.

### Out of scope

- US-COMP-06 evidence summary and compare, except keeping the open/compare entry points.
- US-COMP-07 lists, notes, contact, funnel.
- Admin verification screens (US-ADM-01).
- Inventing `/talent/search` or unpublished filter query keys.
- Recalculating rank in the browser.
- New npm dependencies.

---

## 11. Definition of done (frontend)

- [ ] `/company/talent` searches through `GET /api/v1/talent` with only published query params.
- [ ] Role filter uses slugs from `GET /api/v1/talent/filters`.
- [ ] Cards render OpenAPI `career_role` and `top_skills` without assuming the old string / `skill_id` shape.
- [ ] Missing project, evaluation, and freshness values show not available.
- [ ] Results stay in server order; pagination uses `meta`.
- [ ] Empty search suggests clearing filters the user set, and does not mention hidden candidates.
- [ ] Rationale renders only when `rationale` is present, using keys that arrive.
- [ ] Unpublished COMP-01 filters stay hidden and unsent.
- [ ] Quick Links and sidebar still open Talent Search.
- [ ] EN/AR and RTL.
- [ ] Vitest covers the published row shape.
- [ ] No new npm dependencies.

---

## 12. OpenAPI confirmation result

Checked against the published SkillSpan OpenAPI on 22 Dec 2026. The docs session was a **learner**, so company list/filter bodies were not observed.

1. `GET /api/v1/talent` — **confirmed**. Query: `search`, `career_role`, `min_readiness`, `sort` (`readiness` \| `recent`), `project_id`, `page`, `per_page`.
2. `GET /api/v1/talent/search` — **not in OpenAPI**. Live **404**.
3. `GET /api/v1/talent/filters` — **confirmed**. `career_roles[{ id, slug, title }]`, `readiness_bands[]` only.
4. `GET /api/v1/talent/{student}` — **confirmed**. 404 when the student is not visible. Summary UI is US-COMP-06.
5. List item `career_role` is an **object** `{ id, slug, title }` in OpenAPI. Current frontend treats it as a string.
6. List `top_skills` uses `TalentSkill` (`verified`, `max_level`). Current mapper also looks for older keys.
7. List schema does **not** publish location, languages, project counts, evaluation counts, or a freshness timestamp.
8. `rationale` is a nullable **open object**. Inner factor keys are unpublished.
9. Skills / location / language / availability query filters are **unpublished**.
10. Live learner calls to `/talent` and `/talent/filters` returned **403** `COMPANY_ADMIN_ONLY`.
11. Dashboard `permissions` is an open object. `can_search_talent` remains `TODO(api)`.
12. Existing UI, routes, Quick Links, cache, i18n, and preview tests already cover most of the screen. The implementation work is contract alignment, not a new page.
