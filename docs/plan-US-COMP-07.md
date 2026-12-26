# Plan: US-COMP-07 — Candidate Shortlists, Internal Notes, Contact & Funnel Analytics

**Story:** US-COMP-07 (Sprint 6)  
**Source:** [docs/sprint-6.md](./sprint-6.md) §10  
**Contract source:** SkillSpan OpenAPI at `https://skillspan.alwaysdata.net/api/documentation` (`/docs?api-docs.json`), read from the signed-in docs session on 23 Dec 2026.  
**Scope:** Frontend only  
**Status:** Implemented. Live API check on 24 Dec 2026 recorded in §13. Contact and note POSTs are not yet run live.

OpenAPI is the published contract. Where OpenAPI and a live company payload disagree, this plan records both and the frontend must read the live payload. Do not invent field names, contact-type enums, rate-limit numbers, funnel keys, or routes that neither source confirms. Swagger **Example Value** entries are placeholders.

OpenAPI `servers.url` is `/api`, so documented `/v1/...` paths are called as `/api/v1/...`.

The sprint API section names five proposed paths. OpenAPI now publishes those names, plus the GET / PATCH / DELETE list routes the screens already call. `talentApi.js` still comments several of them as `TODO(api)` “not in the guide yet”. That comment is stale.

US-COMP-05 and US-COMP-06 already open save / notes / contact from search and the candidate summary. This story keeps those entry points and does not rebuild search, summary, or compare.

---

## 1. Goal and acceptance criteria

### Goal

As an authorized company representative, save candidate lists with internal notes, contact or invite candidates within consent and rate limits, and see aggregate project and candidate funnels, so the organization can follow up on suitable talent in an auditable way.

### Acceptance criteria (frontend ownership)

| ID | Criterion | Frontend responsibility |
| --- | --- | --- |
| AC-01 | Representatives can create, rename, and delete saved candidate lists | Existing `/company/talent/lists`. `POST /api/v1/talent/lists`, `PATCH` / `DELETE /api/v1/talent/lists/{list}`. |
| AC-02 | Saved lists and notes are visible only within the organization | Backend. FE shows the organization-only copy already on the lists and notes UI. A list the caller may not see is the existing not-found state. |
| AC-03 | Internal notes store author and timestamp | Existing notes block on `/company/talent/:id`. Render `author` and `created_at` when those keys arrive. |
| AC-04 | Invitations and messages are sent only when consent, preferences, and rate-limit rules are satisfied | FE sends the contact request and disables the action when the profile says the learner is not contactable. The backend re-checks on send. |
| AC-05 | Blocked contact attempts are rejected and may be flagged | Show the server `message` and, when present, a known `code`. Do not invent a flag UI the payload did not describe. |
| AC-06 | Candidates receive in-app notifications for invitations | Backend. FE does not create notifications. Success copy may say the invitation was sent. |
| AC-07 | Contact events are audited | Backend. FE does not post a client-side audit event. |
| AC-08 | Candidates who withdraw consent are hidden from lists and cannot be contacted | List detail already hides withdrawn rows and shows a count. Contact stays blocked when `contactable` is false or the contact call fails. |
| AC-09 | Aggregate project and candidate funnel analytics are displayed on the Company Dashboard | Project / application funnel already sits on `/company/dashboard`. Candidate funnel currently sits on `/company/talent/lists`. AC-09 asks for both on the dashboard. Counts only. |
| AC-10 | Candidate responses (US-COMP-08) appear in the candidate funnel | Render the response / `responded` count only when the live funnel payload includes that figure. Do not invent a responded total. |

Backend-only items (audit storage, notification fan-out, abuse flags, organization isolation) stay on the server. The frontend shows the result.

---

## 2. What already exists

Inspected: `TalentLists.jsx`, `TalentSearch.jsx`, `CandidateSummary.jsx`, `TalentCompare.jsx`, `talentApi.js`, `talentUi.jsx`, `talentMock.js`, `talent.css`, `CompanyDashboard.jsx`, `dashboard/ApplicationFunnel.jsx`, `dashboard/companyDashboardApi.js`, `src/App.jsx`, `src/cache/cacheConfig.js`, `src/components/company/sprint4Messages.js`, `src/components/company/__tests__/TalentLists.test.jsx`, `TalentBroadcast.test.jsx`, `TalentCompareLive.test.jsx`.

### Ready (reuse, do not rebuild)

| Piece | What it does today |
| --- | --- |
| `/company/talent/lists` | Create / rename / delete lists, empty / loading / error, organization-only hint. |
| `/company/talent/lists/:listId` | Open a list, remove a candidate, hidden-count banner, not-found. |
| Search “Save to list” | `SaveToListDialog` on `/company/talent`, including save-all from the tray. |
| Summary save / notes / contact | Side actions on `/company/talent/:id`. Notes show author + time. Contact dialog has invite / message. |
| Search “Message all” | `BroadcastDialog` → `POST /api/v1/talent/contact-all`. Reports `sent_to`, including `0`. |
| Candidate funnel widget | `TalentFunnel` on the lists overview: saved / contacted / responded. Hidden entirely on error. |
| Project funnel | Dashboard `ApplicationFunnel` from `GET /api/v1/company/dashboard` → `funnel { total, stages, byProject }`. |
| Cache | Lists, notes, and `/talent/funnel` already have `CACHE_RULES`. List / note / contact mutations already invalidate those tags. |
| i18n | `tal.lists.*`, `tal.notes.*`, `tal.contact.*`, `tal.funnel.*`, `tal.save.*` already exist in `en` and `ar`. |
| Tests | Preview lists / notes / contact tests, plus a recorded live list-detail shape in `TalentCompareLive.test.jsx`. |

### Gaps against the current OpenAPI and the recorded live list payload

| Gap | Evidence |
| --- | --- |
| Stale `TODO(api)` on published routes | OpenAPI now lists lists, notes, contact, contact-all, `/talent/funnel`, and `/company/analytics/funnel`. `talentApi.js` still describes the sprint POSTs as unconfirmed. |
| List index / detail schemas are open | `GET /talent/lists` → `data[]` open objects + `meta`. `GET /talent/lists/{list}` → `data` open object. Inner keys are unpublished in OpenAPI. |
| Live list detail already seen | `GET /api/v1/talent/lists/4` returned `candidates[{ id, student_id, name }]`. `id` is the list-item id. The profile link must keep using `student_id`. |
| Add-to-list body | OpenAPI: required `student_id` integer, optional `note`. Current live helper already posts one `{ student_id }` per candidate. Sprint text `{ candidate_ids: [] }` is not the published body. |
| Create-list body | OpenAPI: required `name`, optional `description`. Current helper posts `{ name }` only. Do not send unpublished keys. |
| Notes list schema is open | `GET .../notes` → `data[]` open objects + `meta`, optional `per_page`. `POST` body requires `body`. `201` data: `id`, `author` (string), `body`, `created_at`. |
| Contact request schema is thin | OpenAPI request lists only `type` (string) and `project_id` (integer). It does **not** publish `message`, a `type` enum, or 429. Current UI sends `type`, `message`, and optional `project_id`. `201` data: `id`, `student_id`, `candidate_name`, `type`, `message`, `status`, `created_at`. |
| Contact-all request schema is thin | OpenAPI request lists only `type` and `project_id`. Current helper posts `{ message }`. `201` `sent_to` is typed as **string**. Coerce to a number for display. |
| Two funnel GETs | Sprint names `GET /api/v1/company/analytics/funnel`. The lists page calls `GET /api/v1/talent/funnel`. Both are in OpenAPI. Both success messages say “Talent funnel retrieved successfully.” Both `data` objects are open. Inner keys are unpublished. |
| Funnel keys assumed | `getTalentFunnel` reads `saved`, `contacted`, `responded` and turns a missing key into `0`. That invents a count. |
| Candidate funnel placement | AC-09 asks for candidate funnel figures on the Company Dashboard. The widget currently lives only on `/company/talent/lists`. Dashboard already shows the project / application funnel. |
| Compare cannot save a list | Scenario 1: save from search **or comparison**. Search and summary can save. `/company/talent/compare` has no save action. |
| Funnel error is silent | `TalentFunnel` returns `null` on error, so the lists page loses the widget with no retry. |
| Contact block codes | UI maps `CONTACT_NOT_CONSENTED`, `CONTACT_RATE_LIMITED`, `CONTACT_FLAGGED`, `ORGANIZATION_NOT_VERIFIED`. OpenAPI lists 401 / 403 / 404 / 422 only. Keep showing the server `message`. Treat those codes as display aliases only if a live error actually sends them. |
| Rate-limit numbers | OQ-42 is unconfirmed. Preview mock uses “twice this week”. Do not present that number as the live rule. |
| Idempotency header | Screens already send `Idempotency-Key` on create list, add note, and contact. OpenAPI for these operations does not publish the header. Keep `TODO(api)` on the header name. |
| `contact-all` cache | Successful `POST /talent/contact-all` is not in `INVALIDATION_MAP`. Funnel counts can stay stale after a broadcast. |
| Preview mock is not the live contract | `talentMock.js` still uses `contact_allowed`, sample lists, and a local rate limit. Keep it for preview tests only. |

---

## 3. Stack and architecture constraints

Stick to the existing app. **Do not add libraries.**

| Layer | Existing choice |
| --- | --- |
| UI | React 19, JSX, Vite 8 |
| Routing | `/company/talent/lists`, `/company/talent/lists/:listId`, plus existing search / summary / dashboard routes, under `RequireCompanyAuth` |
| HTTP | `companyRequest` / `liveCall` via `src/api.js` `fetch`. No axios. |
| Session | Company cookies, existing 401 session-expired flow |
| Cache | Lists / notes / talent funnel already cached. New funnel GET on the dashboard needs a `CACHE_RULES` row if it is a separate request. Contact-all needs an invalidation row. |
| Styling | Company `cw-*` / `cw-tl-*`. Dashboard funnel uses existing `cw-card` / application-funnel styles. No learner `ps-*`. No evidence Tailwind. |
| i18n | `useCompanyI18n()` `tal.*` in `sprint4Messages.js`, both `en` and `ar` |
| Tests | Vitest + Testing Library. Existing `TalentLists.test.jsx` and `TalentBroadcast.test.jsx` |

React talks only to Laravel `/api/v1`. Do not call FastAPI. Do not treat `VITE_COMPANY_PREVIEW` mock rows as the live contract.

UI quality: follow architecture §5b. Lists, notes, contact, and funnel states need even spacing, readable empty / error / blocked copy, and working RTL. Do not invent a company dark theme.

---

## 4. API contracts

### 4.1 Saved lists — confirmed paths

```
GET    /api/v1/talent/lists                 ?per_page
POST   /api/v1/talent/lists                 { name, description? }
GET    /api/v1/talent/lists/{list}
PATCH  /api/v1/talent/lists/{list}          { name?, description? }
DELETE /api/v1/talent/lists/{list}
POST   /api/v1/talent/lists/{list}/candidates           { student_id, note? }
DELETE /api/v1/talent/lists/{list}/candidates/{student}
```

OpenAPI summaries are generated (`Index lists`, `Store list`, …). Auth errors published: 401, 403. Missing list: 404. Validation: 422.

`GET /lists` 200: `success`, `message` (“Talent lists retrieved successfully.”), `data[]` open objects, `meta` open object, `request_id`.

`POST /lists` 201: `data` open object. Required body key: `name`.

`GET /lists/{list}` 200 schema in OpenAPI is only `{ data: open object }`.

`PATCH` 200: `data` open object. `DELETE` 200 data: `id`, `deleted`.

`POST .../candidates` 200 data keys published: `id`, `student_id`, `name`, `note`, `already_listed`. OpenAPI types `student_id` and `already_listed` as string. A live list row already used numeric-looking ids. Coerce for links; do not invent extra keys.

`DELETE .../candidates/{student}` 200 data: `removed`, `student_id`.

**Live list detail already recorded:**

```
GET /api/v1/talent/lists/4
→ candidates[{ id: 4, student_id: 68, name }, { id: 5, student_id: 25, name }]
```

A later live body may add `candidates_count`, `hidden_count`, `created_by`, timestamps. Map those only when present.

Current `getLists` keeps the widget working only when `unwrapApiData` returns an array. If live `data` is a paginator object, map `data` / `meta` instead of dropping the page.

### 4.2 Internal notes — confirmed paths

```
GET  /api/v1/talent/candidates/{student}/notes    ?per_page
POST /api/v1/talent/candidates/{student}/notes    { body }
```

`GET` 200: `data[]` open objects, `meta` open object, message “Candidate notes retrieved successfully.” Item keys are unpublished in OpenAPI.

`POST` required body: `body`. 201 data: `id`, `author` (string), `body`, `created_at`. Message “Note added successfully.”

Errors: 401, 403, 404, and 422 on POST.

Current `normNote` already accepts `author` as a string or `{ name }`, and `body` or `note`. Keep that. If live `GET` is paginated, read `meta` rather than assuming one unpaged array.

The candidate never sees these notes. The existing private copy stays.

### 4.3 Contact one candidate — confirmed path, thin request schema

```
POST /api/v1/talent/candidates/{student}/contact
```

OpenAPI request properties: `type` string, `project_id` integer. Required array is empty. **`message` is not on the request schema.** The 201 response **does** include `message`.

201 data: `id`, `student_id`, `candidate_name`, `type`, `message`, `status`, `created_at`. Message “Contact request sent to the candidate.”

Errors published: 401, 403, 404, 422. **429 is not published.**

Current UI sends `{ type, message, project_id? }` with `type` `invite` or `message`. Keep that body until a live company call shows a different contract. Do not drop `message` just because OpenAPI omitted it: the dialog requires text, and the success payload returns `message`. Record the live request keys in this plan after the first company contact.

Invite currently loads open company projects for the project picker. Send `project_id` only when the user picked a project.

Profile gate: OpenAPI candidate profile publishes `contactable`. Summary already prefers that boolean.

### 4.4 Contact all visible candidates — confirmed path, thin request schema

```
POST /api/v1/talent/contact-all
```

OpenAPI request properties: `type`, `project_id`. Current helper posts `{ message }`. 201 `data.sent_to` is typed as string. Message field on the envelope is unpublished beyond the usual wrapper.

This broadcast is already on the search page. It is not a separate sprint scenario, but it is a published talent contact route. Keep it. Align the body to the live payload, not to a guessed mix of OpenAPI fields.

`sent_to: 0` stays a real outcome, not a fake success.

### 4.5 Funnels — two published talent-funnel GETs, plus dashboard project funnel

```
GET /api/v1/talent/funnel
GET /api/v1/company/analytics/funnel
GET /api/v1/company/dashboard
```

Sprint proposed name: `GET /api/v1/company/analytics/funnel`.  
Current lists widget: `GET /api/v1/talent/funnel`.

Both talent-funnel GETs: 200 `data` open object, same success message “Talent funnel retrieved successfully.” Errors: 401, 403. Inner keys unpublished.

Dashboard OpenAPI `CompanyDashboard.funnel`:

`total` integer, `stages` object of integer counts, `byProject[{ name, count }]`.

That dashboard block is the existing **project / application** funnel (US-COMP-03). It is not, by itself, the candidate funnel (`saved` / `contacted` / `responded`).

Until a live company funnel body is recorded, do not switch the lists widget from `/talent/funnel` to `/company/analytics/funnel`, and do not assume the two URLs return the same keys. Call one confirmed live 200, map only keys that arrive, and put the candidate counts on the dashboard as AC-09 asks.

If a key is absent, show not available. Do not coerce a missing key to `0`.

### 4.6 Unpublished or unconfirmed for this story

| Item | Status |
| --- | --- |
| Contact `type` enum | OpenAPI type is plain string. UI `invite` / `message` stays until live errors or docs name the enum. |
| Contact request `message` | Missing from OpenAPI request schema. Present on 201 response. Confirm with a live company POST. |
| Contact 429 / block `code` values | Not in OpenAPI. Show server `message`. Keep assumed codes only as optional labels. |
| Rate-limit window and count | OQ-42. Do not hardcode “twice this week” on live screens. |
| Funnel inner keys | **Confirmed live 24 Dec 2026** (§13): `saved`, `contacted`, `responded`, plus `accepted`, `declined`. |
| Funnel stages OQ-51 | AS-18 stages stay unconfirmed. Dashboard already renders whatever `funnel.stages` the server sends, labeled with existing `company.ws.stage.*` keys when those keys match. |
| List / note item schemas | Open objects. Live list detail keys already seen: `id`, `student_id`, `name`. |
| `Idempotency-Key` | Sent today. Header name still `TODO(api)`. |
| List `description` | Published optional field. Current create / rename UI edits `name` only. Do not add a description field unless product asks. |
| Hidden-count key | Lists UI already reads `hidden_count`. Absent from the live list index and detail on 24 Dec 2026, so no hidden count is shown. Do not invent one. |

Related paths that exist and are **out of this story’s write scope**: `/talent`, `/talent/filters`, `/talent/{student}`, `/talent/compare`, student invitation routes from US-COMP-08.

### 4.7 FE rules

- Call the published list / note / contact paths above. Path params are `{list}` and `{student}`.
- Create a list with `{ name }`. Add candidates one `POST` per `student_id`. Keep the current retry-safe loop.
- Open a saved candidate with `student_id`, never the list-item `id`.
- Notes: `GET` then `POST { body }`. Show author and timestamp when present. Newest-first only if the live order is already newest-first or a timestamp exists to sort by.
- Contact: disable when `contactable` is false. On failure, show the shareable server reason. Do not retry automatically.
- Contact-all: report `sent_to` after numeric coercion. Invalidate the talent funnel after success.
- Funnels: aggregate counts only. No candidate names on the widget.
- Hidden list members: count only. Do not name them.
- 404 on a list or notes read: existing not-found copy. Do not say the list or student exists in another organization.
- 403: permission / organization message from the server. 422: server `message` / field errors. 401: existing session flow.
- Consent, preferences, rate limit, and anti-abuse stay on the backend. The frontend does not keep a withdrawn candidate on a list after the next successful list fetch.

---

## 5. UI states

| State | When | UI |
| --- | --- | --- |
| Lists loading | First `GET /talent/lists` | Existing skeleton |
| Lists empty | 200 and no lists | Existing empty card + go to search |
| Lists ready | 200 with rows | Name, count, rename, delete |
| List detail ready | 200 | Candidate rows linking to `/company/talent/{student_id}` |
| List detail empty | 200 and no visible candidates | Existing empty copy |
| Hidden members | Live body includes a hidden count > 0 | Count banner, no names |
| List 404 | Unknown / other organization | Existing “List not found” |
| Notes loading / empty / ready | Summary notes query | Existing skeleton, “No notes yet.”, or author + time |
| Contact allowed | `contactable !== false` | Invite / message dialog |
| Contact blocked before send | `contactable === false` | Disabled button + existing no-contact copy |
| Contact blocked by server | 403 / 422 / other error | Server reason in the dialog |
| Contact success | 201 | Existing invitation / message flash |
| Broadcast success | 201 | Count of `sent_to`, including zero |
| Funnel loading | First funnel GET | Skeleton counts, not a blank hole |
| Funnel ready | 200 with known count keys | Aggregate numbers + organization-only note |
| Funnel missing keys | 200 open object without a count key | Not available for that figure |
| Funnel error | GET failed | Message + Retry. Do not hide the widget with no explanation |
| Dashboard funnels | Company dashboard | Existing project funnel + candidate funnel counts |

RTL: company `[dir='rtl'] .cw` already exists. New strings go in `sprint4Messages.js` `en` and `ar`. Funnel error / retry and any not-available count labels need both languages.

Compare save: if added, reuse `SaveToListDialog` and the existing search / summary save copy. Do not invent a second dialog.

---

## 6. Files

### Create

None required. Lists, notes, contact, broadcast, dashboard project funnel, API helpers, and tests already exist.

Optional later: a focused live-normalizer test file if list / funnel screen tests stay preview-only.

### Modify

| File | Change |
| --- | --- |
| `src/components/company/talent/talentApi.js` | Mark published COMP-07 routes as confirmed. Map open list / note payloads without inventing keys. Keep `student_id` add-to-list. Coerce `sent_to`. Stop turning missing funnel keys into `0`. Keep `TODO(api)` on unpublished request fields, block codes, and `Idempotency-Key`. |
| `src/components/company/talent/TalentLists.jsx` | Keep CRUD and hidden-count. Paginate if live `meta` requires it. Funnel error gets retry. Candidate rows keep using the student id. |
| `src/components/company/talent/CandidateSummary.jsx` | Keep notes and contact. Author may be the OpenAPI string. Contact stays gated by `contactable`. |
| `src/components/company/talent/TalentSearch.jsx` | Keep save-to-list and message-all. No search rebuild. |
| `src/components/company/talent/TalentCompare.jsx` | Scenario 1: add save-to-list for the compared ids, reusing the existing dialog. |
| `src/components/company/talent/talentUi.jsx` | Keep `SaveToListDialog` and `ContactDialog`. Blocked state shows the server reason even when `code` is unpublished. |
| `src/components/company/CompanyDashboard.jsx` | AC-09: show the candidate funnel counts on the dashboard, beside the existing project funnel. Counts only. |
| `src/components/company/dashboard/ApplicationFunnel.jsx` | Keep the project / application funnel. Do not mix candidate names into it. |
| `src/cache/cacheConfig.js` | Invalidate talent funnel after `POST /talent/contact-all`. Add a cache rule if the dashboard calls a funnel GET that is not already covered. |
| `src/components/company/sprint4Messages.js` | Any new labels in `en` and `ar` (funnel retry, not-available count, compare save). |
| `src/components/company/__tests__/TalentLists.test.jsx` | Keep preview tests. Add live-shaped list / notes / funnel coverage with mocked `companyRequest`. |
| `src/components/company/__tests__/TalentBroadcast.test.jsx` | Keep broadcast tests. Assert `sent_to` coercion if a live-shaped string is returned. |
| `src/components/company/__tests__/CompanyDashboard.test.jsx` | Cover the candidate funnel widget once it is on the dashboard. |

### Do not treat as the US-COMP-07 solution

| File | Note |
| --- | --- |
| `TalentSearch.jsx` ranking / filters | US-COMP-05 |
| `CandidateSummary.jsx` evidence tabs | US-COMP-06 |
| Learner `/talent-invitations` | US-COMP-08 student response UI |
| `talentMock.js` | Preview only |
| Admin screens | US-ADM-01. No admin workspace in this frontend. |

---

## 7. Implementation tasks (ordered)

### Phase A — Align the published COMP-07 contract

1. Mark lists, notes, contact, contact-all, `/talent/funnel`, and `/company/analytics/funnel` as OpenAPI-confirmed.
2. Keep create `{ name }` and add `{ student_id }`. Do not send sprint `candidate_ids[]`.
3. Keep list-row navigation on `student_id`.
4. Map notes `author` as the published string, and keep the object fallback for preview.
5. Read list / note `meta` when the live body is paginated.
6. Coerce contact-all `sent_to` to a number.

### Phase B — Lists and notes UI

7. Keep create / rename / delete and the organization-only copy.
8. Keep hidden-candidate count. Do not invent the count if the live key is absent.
9. Notes stay on the summary: private copy, author, timestamp, empty and error states.
10. List 404 stays “not found”.

### Phase C — Contact

11. Keep invite / message on the summary. Gate with `contactable`.
12. Send the current body until a live POST confirms the request keys. Record those keys here.
13. Show the server block reason. Do not rely only on unpublished codes.
14. Keep message-all and report `sent_to`, including `0`.
15. Do not present preview rate-limit numbers as live rules.

### Phase D — Funnels

16. Record a live company body for `/talent/funnel` and `/company/analytics/funnel` before choosing the dashboard source.
17. Map only keys that arrive. Missing counts say not available.
18. Put candidate funnel counts on `/company/dashboard` (AC-09). Keep the existing project / application funnel.
19. Funnel error: message + Retry.
20. Invalidate the funnel after contact, list changes, and contact-all.

### Phase E — Compare save, tests, live check

21. Add save-to-list on the compare page for the visible compared ids.
22. Keep existing preview tests green.
23. Add mocked live-shape tests for list detail (`student_id`), notes `author` string, and funnel open object.
24. Manual: company login → save from search → open `/company/talent/lists` → open a list → summary notes → invite / message → dashboard funnels. Check a blocked contact, a withdrawn candidate on a list, Arabic RTL, and a hidden-id 404. Record live list, notes, contact, and funnel keys in this plan if they differ from OpenAPI.

Starting implementation is possible for the published paths, the recorded live list-detail shape, and the existing screens. Funnel inner keys, contact request `message`, and block codes wait for a live company payload.

---

## 8. High-level flow

```mermaid
flowchart LR
  search[TalentSearch]
  summary[CandidateSummary]
  compare[TalentCompare]
  lists[TalentLists]
  dash[CompanyDashboard]
  apiMod[talentApi]
  listsApi[talent_lists]
  notesApi[talent_notes]
  contactApi[talent_contact]
  funnelApi[talent_funnel]
  laravel[Laravel_api_v1]

  search --> lists
  search --> summary
  compare --> lists
  summary --> lists
  summary --> notesApi
  summary --> contactApi
  lists --> apiMod
  dash --> funnelApi
  apiMod --> listsApi
  apiMod --> notesApi
  apiMod --> contactApi
  apiMod --> funnelApi
  listsApi --> laravel
  notesApi --> laravel
  contactApi --> laravel
  funnelApi --> laravel
```

Search, summary, and compare stay the entry points. Lists, notes, contact, and funnels are this story.

---

## 9. Routing map

| Path | Auth | View |
| --- | --- | --- |
| `/company/talent` | existing | Search + save to list + message all |
| `/company/talent/:id` | existing | Summary + notes + invite / message |
| `/company/talent/compare?ids=` | existing | Compare. Save-to-list is the missing Scenario 1 action |
| `/company/talent/lists` | `RequireCompanyAuth` | Saved lists + current candidate funnel widget |
| `/company/talent/lists/:listId` | `RequireCompanyAuth` | One saved list |
| `/company/dashboard` | existing | Project funnel today. Candidate funnel belongs here for AC-09 |

---

## 10. Dependencies and out of scope

### Depends on

- US-COMP-05 search results and save entry points.
- US-COMP-06 summary and compare screens.
- US-COMP-08 visibility, contact preferences, and invitation responses, enforced by the backend.
- Approved organization and company-admin gate on the talent routes.
- Existing lists / notes / contact UI, company i18n, and talent cache rules.
- Existing dashboard project funnel from `GET /api/v1/company/dashboard`.

### Out of scope

- US-COMP-05 search filters and ranking.
- US-COMP-06 evidence summary and compare table, except adding save-to-list on compare.
- Student invitation inbox (US-COMP-08).
- Admin verification screens (US-ADM-01).
- Inventing contact enums, rate-limit numbers, or funnel keys.
- Building a description editor for lists unless product asks.
- New npm dependencies.

---

## 11. Definition of done (frontend)

- [x] Lists load and mutate through the published `/api/v1/talent/lists*` paths.
- [x] Create sends `{ name }`. Add-to-list sends `{ student_id }` per candidate.
- [x] Saved-candidate links use `student_id`.
- [x] Rename and delete work, with confirm on delete.
- [ ] Notes `GET` / `POST { body }` render author and timestamp when present. *(Code and tests done. No live note exists yet, and a live POST was not sent.)*
- [ ] Contact stays blocked when the learner is not contactable, and a server block shows a shareable reason. *(Code and tests done. Live contact not run.)*
- [x] Message-all reports `sent_to`, including zero.
- [ ] Withdrawn candidates stay hidden on a list and are counted only when the payload includes that count. *(Live list bodies carry no hidden count. A withdrawn candidate was not tested live.)*
- [x] Dashboard shows aggregate project funnel and candidate funnel counts, with no personal data.
- [x] Missing funnel keys say not available. Funnel errors offer Retry.
- [x] Compare can save the compared candidates to a list.
- [ ] EN/AR and RTL. *(Strings exist in both languages. A visual RTL check in the browser is still to do.)*
- [x] Vitest covers the live list-detail shape and the published notes create payload.
- [x] No new npm dependencies.

---

## 12. OpenAPI confirmation result

Checked against the published SkillSpan OpenAPI on 23 Dec 2026.

1. `GET/POST /api/v1/talent/lists` — **confirmed**. POST requires `name`. GET `data[]` items are open objects, with `meta` and optional `per_page`.
2. `GET/PATCH/DELETE /api/v1/talent/lists/{list}` — **confirmed**. PATCH accepts `name` and `description`. DELETE returns `id`, `deleted`.
3. `POST /api/v1/talent/lists/{list}/candidates` — **confirmed**. Required `student_id`. Optional `note`. Not `candidate_ids[]`.
4. `DELETE /api/v1/talent/lists/{list}/candidates/{student}` — **confirmed**.
5. `GET/POST /api/v1/talent/candidates/{student}/notes` — **confirmed**. POST requires `body`. POST 201 `author` is a string.
6. `POST /api/v1/talent/candidates/{student}/contact` — **confirmed path**. Request schema lists `type` and `project_id` only. 201 includes `message`. 429 is unpublished.
7. `POST /api/v1/talent/contact-all` — **confirmed path**. Request schema lists `type` and `project_id`. Current client sends `message`. 201 `sent_to` is typed as string.
8. `GET /api/v1/talent/funnel` and `GET /api/v1/company/analytics/funnel` — **both confirmed**. Both `data` objects are open. Sprint named the company analytics path. The lists page currently calls `/talent/funnel`.
9. `GET /api/v1/company/dashboard` `funnel` — **confirmed** as `{ total, stages, byProject }`. That is the project / application funnel already on the dashboard.
10. Live list detail already recorded: candidates carry both list-item `id` and `student_id`.
11. Live company bodies for list index, notes list, and both funnel GETs were **unseen** in this planning pass. They were recorded on 24 Dec 2026 (§13). The contact POST is still unseen.
12. Existing lists, notes, contact, broadcast, routes, i18n, cache, and preview tests already cover most of the story. The implementation work is contract alignment, dashboard candidate-funnel placement, compare save, and honest empty / error funnel states — not a new lists product.

---

## 13. Live API check (24 Dec 2026)

Run with a company admin account on a verified organization. Only read calls, plus one temporary list that was deleted at the end. No contact, broadcast, or note was sent.

| Call | Live result | Frontend |
| --- | --- | --- |
| `GET /api/v1/talent/funnel` | 200. `data { saved, contacted, responded, accepted, declined }` | Matches. The widget shows the first three. |
| `GET /api/v1/company/analytics/funnel` | 200. Same keys and values as `/talent/funnel` | Lists and dashboard keep `/talent/funnel`. |
| `GET /api/v1/talent/lists` | 200. `data[{ id, name, description, candidates_count, creator { id, name }, created_at, updated_at }]`, `meta { current_page, last_page, per_page, total }` | **Fixed:** the creator name now comes from `creator` (the code read `created_by`). No `hidden_count`. |
| `GET /api/v1/talent/lists/{list}` | 200. Index keys plus `candidates[{ id, student_id, name, note, added_at }]` | Matches. Rows link with `student_id`. |
| `POST /api/v1/talent/lists` `{ name }` | 201. Same shape as detail | Matches. |
| `PATCH /api/v1/talent/lists/{list}` `{ name }` | 200 | Matches. |
| `POST .../candidates` `{ student_id }` | 201 `already_listed: false`. The same call again gives 200 “Candidate is already on this list.” with `already_listed: true` | The retry-safe loop is confirmed. |
| `DELETE .../candidates/{student}` | 200. `{ student_id, removed }` | Matches. |
| `DELETE /api/v1/talent/lists/{list}` | 200. `{ id, deleted }`. A later GET gives 404 `TALENT_LIST_NOT_FOUND` | Existing not-found state. |
| `GET .../candidates/{student}/notes` | 200. `data[]` plus the same `meta` keys | Matches. No notes existed, so item keys are still unseen. |
| `GET /api/v1/talent/{student}` | `contactable: true`, `contact_allowed: true` | The contact gate reads `contactable`. |

Cookie-authenticated mutations need an allowed `Origin` (`http://localhost:5173` in dev) together with `X-Requested-With: XMLHttpRequest`. Without them the API answers 419 `CSRF_ORIGIN_MISMATCH`. The app already sends both.

**Still not run live:** the contact POST (request `message` key, block codes, 429), contact-all, the note POST, a withdrawn candidate on a list, and a visual EN/AR RTL pass. The POSTs notify a real learner or cannot be deleted, so run them only against a test learner account.
