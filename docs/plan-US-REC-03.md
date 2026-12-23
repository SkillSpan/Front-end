# Plan: US-REC-03 — Recommendation Feedback, Hiding & Reporting

**Story:** US-REC-03 (Sprint 6)  
**Source:** [docs/sprint-6.md](./sprint-6.md) §7  
**Contract source:** SkillSpan OpenAPI at `https://skillspan.alwaysdata.net/api/documentation` (`/docs?api-docs.json`), read from the signed-in docs session on 22 Dec 2026.  
**Scope:** Frontend only  
**Status:** Implementation plan. No application code in this document.

OpenAPI is the published contract. Where OpenAPI and the live payload disagree, this plan records both and the frontend must read the live payload. Do not invent field names, event enums, report categories, restore routes, or rating write paths that neither source confirms. Swagger **Example Value** entries are placeholders.

OpenAPI `servers.url` is `/api`, so documented `/v1/...` paths are called as `/api/v1/...`.

US-REC-02 already built `/recommendations`. This story adds Save / Hide / Decline / Rate / Report on those cards, plus Saved and Hidden lists. It does not rebuild explanation, ranking, or admin review (US-REC-05).

---

## 1. Goal and acceptance criteria

### Goal

As a student, save, hide, rate, and report recommendations, so the platform knows what was useful and a wrong or unfair recommendation can be reviewed.

### Acceptance criteria (frontend ownership)

| ID | Criterion | Frontend responsibility |
| --- | --- | --- |
| AC-01 | Save, hide or decline, rate, and report | Card actions on `/recommendations`. Rate and report POST stay blocked until the write contract is confirmed (see §4). |
| AC-02 | Hide and decline accept an optional reason | Dialog + optional `reason` on the confirmed feedback body. Max length 2000 from OpenAPI. |
| AC-03 | Hidden items are suppressed for the configured period | Backend owns the window. FE lists hidden items and does not invent a period (OQ-48). |
| AC-04 | Every action creates a timestamped event linked to the version | Confirmed write path today is `POST .../feedback`. `POST .../events` stays `TODO(api)` until `event_type` and `version` are published. |
| AC-05 | Reports enter the review queue with version, reason, and audit metadata | Path exists. `category` enum and `version` source are unpublished. Do not POST until confirmed. |
| AC-06 | Statuses use SRS Table 75 | Render `status` when the card includes it. Live role cards currently send `generated`. Do not invent other status strings. |
| AC-07 | Feedback does not change ranking outside approved configuration | FE does not re-rank locally after save/hide. Reload the list from the server. |
| AC-08 | View saved and hidden recommendations and restore a hidden item | `GET .../saved` and `GET .../hidden` are confirmed. Restore has **no** published path. |
| AC-09 | Report outcomes are notified where appropriate | Reuse the existing notifications bell. Do not invent a report-outcome notification type. |

---

## 2. What already exists

Inspected: `src/api.js`, `src/components/learner/ProjectDetailsView.jsx`, `src/components/learner/RecommendationsView.jsx`, `src/components/learner/recommendationsApi.js`, `src/cache/cacheConfig.js`, `src/App.jsx`, `src/navRoutes.js`, `src/i18n/messages.js`, `src/i18n/projectsMessages.js`.

### Ready (reuse, do not rebuild)

| Piece | What it does today |
| --- | --- |
| `submitRecommendationFeedback(id, payload)` | `POST /api/v1/recommendations/{id}/feedback` with `{ event_type }`. Used by project details. |
| Project details Save / Hide / Not relevant | Sends `save` / `hide` / `decline`. Looks up `recommendationId` from the **untyped** `GET /api/v1/recommendations`. Undo only resets local `recState`. It does not call the API. Hide/decline send no `reason`. |
| `/recommendations` (US-REC-02) | Four type tabs, Why this?, empty/loading/error. Cards already receive live `saved` and `rating_options`, and `normalizeRecommendation` keeps them on `raw`. The page does not render Save / Hide / Rate / Report. |
| Typed list helper | `getTypedRecommendations` keeps the full envelope. |
| Cache | `GET /api/v1/recommendations` and explanation are cached. Successful POST under `/api/v1/recommendations/` already invalidates tag `recommendations`. |
| Notifications | Existing `GET /api/v1/notifications`. Current student sample rows are `talent_invitation`. No report-outcome row was observed. |
| i18n | Projects already has Save / Hide / Not relevant / Undo. Recommendations page uses `rec.*` in `messages.js`. |

### Missing for US-REC-03

| Gap | Evidence |
| --- | --- |
| No Save / Hide / Decline / Rate / Report on `/recommendations` | `RecommendationsView` only has Why this? and Open. |
| Feedback helper is not used by the new page | Only `ProjectDetailsView` calls `submitRecommendationFeedback`. |
| Hide/decline reason dialog does not exist | Project details sends `{ event_type }` only. OpenAPI feedback accepts optional `reason`. |
| No Saved / Hidden lists in the UI | OpenAPI and live both have `GET /saved` and `GET /hidden`. No route, tab, or helper. |
| No report dialog | `POST .../reports` exists. No frontend helper. |
| Rating UI missing | Live role cards include `rating_options: [1,2,3,4,5]`. No confirmed write field on `/feedback`. |
| Restore missing | Story AC-08 asks for restore. OpenAPI has no restore path. Live `GET /api/v1/recommendations/11/restore` returned 404. |
| `saved` / `rating_options` not normalized | US-REC-02 left them on `raw`. |
| Saved/Hidden GET not in `CACHE_RULES` | List rule is `/api/v1/recommendations$`, so `/saved` and `/hidden` miss that rule. |
| Project-details lookup can miss the id | Untyped list for the current student is `data: []`. Typed role rows exist (`id` 11–14). Save on a project with no stored untyped row already shows “No recommendation record…”. |

US-REC-02 left Save / Hide / Rate / Report off the new page on purpose. This story adds them there and keeps the existing project-details buttons (BR-11: do not build project hide/decline twice).

---

## 3. Stack and architecture constraints

Stick to the existing app. **Do not add libraries.**

| Layer | Existing choice |
| --- | --- |
| UI | React 19, JSX, Vite 8 |
| Routing | React Router 7, `RequireAuth`, `WorkspacePage` + `LearnerWorkspace` |
| HTTP | `fetch` via `src/api.js`. Extend `recommendationsApi.js` with `companyRequest` and keep the full envelope. |
| Session | `withAuth: true`, cookies, existing 401 session-expired flow |
| Cache | `src/cache/cacheConfig.js` |
| Styling | Existing `recommendations.css`. Logical properties. No Tailwind on this learner page. |
| i18n | `useI18n()` `rec.*` keys in `messages.js`, both `en` and `ar` |
| Tests | Vitest + Testing Library beside the feature |

React talks only to Laravel `/api/v1`. Do not call FastAPI. Do not add npm packages. Do not restyle with Settings `ps-*` or evidence Tailwind.

---

## 4. API contracts

### 4.1 Feedback — confirmed, already used

```
POST /api/v1/recommendations/{recommendation}/feedback
```

OpenAPI path param `recommendation` is an **integer**. Documented errors: 401, 403 `RECOMMENDATION_NOT_OWNED`, 404 `RECOMMENDATION_NOT_FOUND`, 422 `RECOMMENDATION_FEEDBACK_UNSUPPORTED` or validation.

Required body:

| Field | OpenAPI |
| --- | --- |
| `event_type` | Enum: `save`, `hide`, `decline` |
| `reason` | Optional, nullable string, `maxLength` 2000 |

OpenAPI description: learner-facing `save` → stored `save`, `hide` → `hide`, `decline` → stored `reject`. Only the owning learner may submit. **“No suppression window is applied — only the event is recorded.”** That sentence conflicts with story BR-03. The frontend still uses this confirmed path for save/hide/decline and does not invent a second suppress API.

OpenAPI 201 `data`: `id`, `recommendation_id`, `event_type`, `reason`, `occurred_at`. Envelope also has `success`, `message`, `request_id`. Examples in the schema are placeholders.

**FE rules**

- Send only `event_type` from the published enum.
- Send `reason` only when the student typed one.
- Keep existing `submitRecommendationFeedback` for project details, or move both callers to `recommendationsApi.js` without changing the path or enum.
- After success, invalidate recommendations (already done by `api.js`) and refresh the visible list from GET.
- 401 → existing session flow. 403/404/422 → server `message`. Do not mark the card saved/hidden unless the POST succeeded.

This is the only confirmed write path for save / hide / decline.

### 4.2 Saved list — confirmed path, item schema incomplete

```
GET /api/v1/recommendations/saved
```

OpenAPI query: `page`, `per_page`. 200 `data` is an **open object**. Errors: 401, 403.

**Live 200 (22 Dec 2026, current student)** — empty:

```json
{
  "data": [],
  "meta": { "current_page": 1, "last_page": 1, "per_page": 15, "total": 0 },
  "limiting_reasons": ["No eligible recommendations are available for this category."],
  "next_actions": ["Review your career roadmap and complete skill evidence."]
}
```

`limiting_reasons` / `next_actions` are live fields, same empty copy as the typed recommendation tabs. They are not in the OpenAPI 200 schema. Keep the full envelope. `unwrapApiData()` would drop them.

No saved **item** was returned, so item keys are unconfirmed. When a row arrives, map only keys that are present. Reuse `normalizeRecommendation` if the row looks like a typed card (`id`, `title`, `type`, …). Leave unknown keys on `raw`.

### 4.3 Hidden list — confirmed path, item schema incomplete

```
GET /api/v1/recommendations/hidden
```

Same OpenAPI shape and errors as saved. Live 200 for the current student was the same empty envelope as §4.2.

No hidden item was returned. Do not assume hidden rows include `reason`, `suppressed_until`, or restore flags until a live row shows them.

### 4.4 Reports — path confirmed, category enum and version source unpublished

```
POST /api/v1/recommendations/{recommendation}/reports
```

OpenAPI path param is a **string**. Required body: `version`, `category`, `idempotency_key`. Optional: `comment`. 201 `data`: `id` (integer), `status` (string). Errors: 401, 403, 404, 422.

**Not published**

- `category` enum. Story copy says unsafe / irrelevant / unfair. Those words are **not** an OpenAPI enum. Do not POST them until backend confirms the accepted values.
- Which string to send as `version`. Live role cards have `algorithm_version` and `config_version`, not a field named `version`.
- Whether `idempotency_key` is body-only (OpenAPI) or also the Sprint 4 `Idempotency-Key` header (`TODO(api)` in `shared.js`).

Until those three are confirmed, the UI may open a report dialog for layout only in a later phase, but the implementation must not POST. Mark `TODO(api)`.

### 4.5 Events — path confirmed, enum not published

```
POST /api/v1/recommendations/{recommendation}/events
```

Required body: `event_type`, `version`, `idempotency_key`, `timestamp`. Optional: `reason`, `rating` (integer). 201 `data` is an open object. Errors: 401, 403, 404, 422.

`event_type` has **no enum**. Sprint text asks the frontend to “send feedback events through the events API”. The published, already-working save/hide/decline contract is `/feedback` (§4.1). Do not POST `/events` until backend confirms:

- allowed `event_type` values, including any rate / view / open / restore names
- which version string to send
- whether `rating` on this path is the rating write

Live typed cards currently include `rating_options: [1, 2, 3, 4, 5]`. That confirms a display scale for this environment. It does **not** confirm the write path. OQ-45 remains open in the sprint doc; the live card is newer evidence for display only.

### 4.6 Restore / unsave — not in OpenAPI

Story AC-08: restore a hidden item. OpenAPI recommendation paths are only:

- `GET /v1/recommendations`
- `GET /v1/recommendations/saved`
- `GET /v1/recommendations/hidden`
- `GET /v1/recommendations/{recommendation}/explanation`
- `POST /v1/recommendations/{recommendation}/feedback`
- `POST /v1/recommendations/{recommendation}/events`
- `POST /v1/recommendations/{recommendation}/reports`

Live checks on 22 Dec 2026, student session:

| Request | Result |
| --- | --- |
| `GET /api/v1/recommendations/11/restore` | 404 route not found |
| `GET /api/v1/recommendations/hidden/11` | 404 route not found |
| `GET /api/v1/recommendations/saved/11` | 404 route not found |
| `GET /api/v1/recommendations/11` | 404 route not found |

Do not invent `POST .../restore`, `DELETE .../hidden`, or an `unsave` / `unhide` `event_type`. Hidden list can load. Restore stays `TODO(api)` and the button stays hidden or disabled with copy that restore is unavailable.

Project-details Undo stays local until a confirmed reverse action exists.

### 4.7 Related reads already confirmed

| Path | Use in this story |
| --- | --- |
| `GET /api/v1/recommendations?type=` | Typed cards. Live role rows include `saved`, `status`, `rating_options`. |
| `GET /api/v1/recommendations` (no `type`) | Still used by project details to find `recommendationId`. Untyped list is empty for the current student. |
| `GET /api/v1/notifications` | Outcome notices if the server sends them. Sample keys: `id`, `category`, `channel`, `title`, `body`, `link`, `event_key`, `is_read`, `read_at`, `created_at`. |

### 4.8 OpenAPI / live gaps (do not invent)

- Saved/hidden **item** schema (lists were empty)
- Restore / unsave / unhide path and body
- `/events` `event_type` enum and `version` source
- `/reports` `category` enum and `version` source
- Rating **write** path (`/feedback` has no `rating`; `/events.rating` is optional and unused until the enum is confirmed)
- Suppression period and material-change rule (OQ-48)
- Whether hide on `/feedback` actually removes the card from `GET ?type=` (OpenAPI says feedback records the event only)
- Report-outcome notification `category` / `event_key` / `link`
- Dedicated 503 on these routes

Sprint draft names in US-REC-03 §API match the published paths for events, reports, saved, and hidden. Feedback is the extra confirmed path already in OpenAPI and in `api.js`.

---

## 5. UI states

Saved and Hidden load independently from the type tabs.

| State | When | UI |
| --- | --- | --- |
| Loading | First fetch, no usable answer | “Loading…” on that list or action. Other tabs stay usable. |
| Ready | 200 and `data.length > 0` | Cards. Show `saved` when the field is present. |
| Empty | 200 and `data` is `[]` | Empty copy. If `limiting_reasons` / `next_actions` are present, show them. Do not fill from `GET /projects`. |
| Unavailable | Network error, timeout, 5xx | Safe message, Retry. No invented rows. |
| Error | 422 or other 4xx except 401 | Server `message`, Retry. |
| Saving | Feedback POST in flight | Disable that card’s actions. |
| Feedback error | 403 / 404 / 422 / network | Keep previous card state. Show server message. |
| Reason dialog | Hide or Decline | Optional reason, max 2000. Cancel sends nothing. |
| Rate | Card has `rating_options` | Show those values as labeled choices. Do not POST until §4.5 is closed. |
| Report | Student opens Report | Dialog can collect category/comment only after `category` enum is confirmed. Until then, no POST. |
| Report received | Confirmed 201 | Show confirmation from response `id` / `status` when present. |
| Restore | Hidden row | Control stays unavailable while §4.6 is open. |
| Not actionable | Same as US-REC-02 | Open stays disabled. Feedback may still be allowed if the id exists; do not invent a rule the API did not state. |

RTL: `dir` from preferences; logical CSS; Arabic strings.

---

## 6. Files

### Create

| File | Role |
| --- | --- |
| `src/components/learner/__tests__/recommendationFeedback.test.js` | Feedback path/body, saved/hidden paths, envelope kept. No guessed enums. |
| `src/components/learner/__tests__/RecommendationsFeedbackView.test.jsx` | Save/hide/decline success and error, reason dialog, saved/hidden empty, restore control absent or disabled. |

No new page file is required if Saved / Hidden are tabs on `RecommendationsView`.

### Modify

| File | Change |
| --- | --- |
| `src/components/learner/recommendationsApi.js` | `submitRecommendationFeedback` wrapper or re-export; `getSavedRecommendations`; `getHiddenRecommendations`. Keep full envelopes. Normalize live `saved` and `rating_options` when present. Reports/events/restore helpers only after `TODO(api)` closes. |
| `src/components/learner/RecommendationsView.jsx` | Card actions Save / Hide / Not relevant. Saved and Hidden tabs. Reason dialog. Refresh lists after feedback. Rate/Report UI only as far as §4 allows. |
| `src/components/learner/recommendations.css` | Action row, dialogs, saved/hidden empty. Logical properties. |
| `src/components/learner/ProjectDetailsView.jsx` | Keep existing buttons. Optionally send optional hide/decline `reason` through the same feedback helper. Do not add a second project-only feedback API. Leave Undo local until restore/unsave is confirmed. |
| `src/api.js` | Keep `submitRecommendationFeedback`. New list helpers live in `recommendationsApi.js`. |
| `src/cache/cacheConfig.js` | Cache `GET /recommendations/saved` and `GET /recommendations/hidden` with tag `recommendations`. |
| `src/i18n/messages.js` | New `rec.*` strings in `en` and `ar`. |
| `src/components/learner/__tests__/recommendationsApi.test.js` | Extend if the normalizer starts reading `saved` / `rating_options`. |

### Do not treat as the US-REC-03 solution

| File | Note |
| --- | --- |
| `src/components/learner/TalentDiscoveryView.jsx` | Unrelated prototype. |
| Assistant report (`PUT /assistant/interactions/{id}/report`) | Different story. |
| Company talent shortlists | Different save model. |
| US-REC-05 admin review | Out of this frontend. |
| `POST /events` with guessed `event_type` | Forbidden until the enum is published. |

No new sidebar item is required. Saved and Hidden live on `/recommendations`.

---

## 7. Implementation tasks (ordered)

### Phase A — API module and cache

1. Add saved/hidden GET helpers that return the full envelope (`data`, `meta`, `limiting_reasons`, `next_actions`).
2. Point recommendation-page save/hide/decline at the confirmed feedback path and enum `save` \| `hide` \| `decline`. Optional `reason`.
3. Normalize `saved` and `rating_options` only when those keys are present.
4. Cache saved/hidden GETs. Keep mutation invalidation on tag `recommendations`.
5. Do not add restore, events, or reports POST helpers yet.

### Phase B — Card actions on `/recommendations`

6. On each typed card, add Save, Hide, and Not relevant.
7. Hide and Not relevant open an optional-reason dialog (`maxLength` 2000).
8. Success updates from the server list, not from a local rank change.
9. Failure leaves the previous state and shows the server message.
10. If the card already has `saved: true`, reflect that. Do not invent unsave.

### Phase C — Saved and Hidden lists

11. Add Saved and Hidden tabs on `/recommendations`.
12. Empty / loading / unavailable / error as §5.
13. Opening a saved or hidden card uses the same US-REC-02 open rules when the needed ids/urls are present.
14. Restore control stays off until a path is confirmed.

### Phase D — Keep project details intact

15. Leave Save / Hide / Not relevant on project details.
16. Optionally pass the same optional reason.
17. Do not look up ids from invented fields. If the untyped list has no row, keep the existing “no recommendation record” error.

### Phase E — Rate and report, blocked on contract

18. If `rating_options` is a non-empty array, show those labeled values. No POST.
19. Report dialog and POST wait for confirmed `category` values and `version` source.
20. `/events` stays unsent.

### Phase F — Tests and live check

21. API tests: feedback body uses only published `event_type` values; saved/hidden query paths; empty envelope kept.
22. UI tests: save success, hide with reason, error keeps state, saved/hidden empty, restore not offered as a working action, EN labels.
23. Manual: role card save on staging; confirm `GET /saved`; Arabic RTL; project-details buttons still work when an untyped recommendation id exists.
24. After backend confirms restore / rating write / report category+version, add those calls in a follow-up. Do not guess them in this story’s first implementation.

---

## 8. High-level flow

```mermaid
flowchart LR
  page[RecommendationsView]
  apiMod[recommendationsApi]
  feedback[POST_feedback]
  saved[GET_saved]
  hidden[GET_hidden]
  details[ProjectDetailsView]
  laravel[Laravel_api_v1]

  page --> apiMod
  details --> feedback
  apiMod --> feedback
  apiMod --> saved
  apiMod --> hidden
  feedback --> laravel
  saved --> laravel
  hidden --> laravel
```

Rate, report, events, and restore stay off this diagram until their contracts are confirmed.

---

## 9. Routing map (target)

| Path | Auth | View |
| --- | --- | --- |
| `/recommendations` | `RequireAuth` | Type tabs + Saved + Hidden on the existing page |
| `/projects` | existing | Project details Save / Hide / Not relevant stay |
| `/dashboard` | existing | Unchanged entry to Recommendations |
| Notifications popover | existing | Show a report outcome only if the server sends a normal notification row |

No `/recommendations/saved` frontend route is required.

---

## 10. Dependencies and out of scope

### Depends on

- US-REC-02 page, typed list, and card ids.
- Confirmed `POST .../feedback` and `GET .../saved` / `GET .../hidden`.
- Existing project-details feedback buttons.
- Existing notifications list for AC-09.

### Out of scope

- US-REC-04 ranking, diversity, suppression engine.
- US-REC-05 admin report review.
- Inventing restore, rating POST, report category values, or `/events` enums.
- Rebuilding Check match.
- Company or admin workspaces.
- New npm dependencies.

---

## 11. Definition of done (frontend)

- [ ] `/recommendations` cards can save, hide, and decline through `POST /api/v1/recommendations/{id}/feedback` with `event_type` `save` \| `hide` \| `decline`.
- [ ] Hide and decline can send an optional `reason`.
- [ ] Saved and Hidden lists call the confirmed GET paths and handle empty/loading/error.
- [ ] Failed feedback does not pretend the action succeeded.
- [ ] Project-details Save / Hide / Not relevant still work.
- [ ] Rating values render from live `rating_options` when present, with no guessed POST.
- [ ] Report POST, `/events` POST, and restore stay `TODO(api)` until category, version, event enum, and restore path are confirmed.
- [ ] EN/AR and RTL.
- [ ] Vitest covers feedback body and saved/hidden empty states.
- [ ] No new npm dependencies.

Starting implementation now is possible for **save / hide / decline / saved list / hidden list**. Rating write, report submit, events, and restore wait for backend confirmation.

---

## 12. OpenAPI confirmation result

Checked against the published SkillSpan OpenAPI and one live student session on 22 Dec 2026:

1. `POST /api/v1/recommendations/{recommendation}/feedback` — **confirmed**. `event_type` enum `save` \| `hide` \| `decline` **confirmed**. Optional `reason` **confirmed**.
2. `GET /api/v1/recommendations/saved` — **confirmed**. Live empty envelope includes `limiting_reasons` and `next_actions`. Item schema **unseen**.
3. `GET /api/v1/recommendations/hidden` — **confirmed**. Same empty live envelope. Item schema **unseen**.
4. `POST /api/v1/recommendations/{recommendation}/reports` — **path confirmed**. `category` enum **not published**. `version` source **not published**.
5. `POST /api/v1/recommendations/{recommendation}/events` — **path confirmed**. `event_type` enum **not published**. Optional `rating` integer **published**, write usage **unconfirmed**.
6. Restore / unsave / unhide — **not in OpenAPI**. Guessed restore URLs returned **404**.
7. Live typed role cards include `saved: false`, `status: "generated"`, `rating_options: [1,2,3,4,5]`.
8. Current student saved and hidden lists are empty. Typed project list is empty. Typed role list still has 4 cards.
9. Feedback OpenAPI text says no suppression window is applied. Story BR-03 still expects suppression. FE does not invent a suppress API.
10. Current notifications sample has no report-outcome row.
