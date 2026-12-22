# Plan: US-COMP-08 — Student Talent-Discovery Visibility, Contact Preferences & Invitations

**Story:** US-COMP-08 (Sprint 6)  
**Source:** [docs/sprint-6.md](./sprint-6.md) §5  
**Contract source:** SkillSpan OpenAPI at `https://skillspan.alwaysdata.net/api/documentation` (`/docs?api-docs.json`)  
**Scope:** Frontend only  
**Status:** Implementation plan — contracts aligned to the published OpenAPI. No application code in this document.

OpenAPI is the contract for this story. Swagger **Example Value** entries such as `additionalProp1` are generator placeholders, not field names. Where OpenAPI documents only `data` as an open object, the frontend reads the live payload and does not invent keys.

---

## 1. Goal and acceptance criteria

### Goal

As a student, control whether companies can find me in talent search and contact me, and answer invitations I receive, so my record is only discovered and used the way I allowed.

### Acceptance criteria (frontend ownership)

| ID | Criterion | Frontend responsibility |
| --- | --- | --- |
| AC-01 | Turn company visibility on/off | Privacy UI + PATCH talent-visibility (`company_visible`) |
| AC-02 | Choose which record sections companies see | Section controls + PATCH `visible_sections` |
| AC-03 | Visibility off → excluded from search / compare / lists | UI only; **backend** enforces (US-COMP-05/06/07). FE shows immediate local state after save |
| AC-04 | Private items never appear in company views | Section controls; backend omits private items |
| AC-05 | Consent stored with version and timestamp | Confirm consent in UI and send `consent_given` / `consent_version` on enable. Version and grant time stay server-side. |
| AC-06 | Contact preferences applied to every contact attempt | Contact prefs UI + PATCH; backend blocks company contact |
| AC-07 | Each invitation creates one in-app notification | Consume notification deep link; do not create notifications client-side |
| AC-08 | Accept or decline an invitation | Invitation detail + POST response |
| AC-09 | View history of invitations received | Invitation list view |

---

## 2. Stack and architecture constraints

Stick to the existing app. **Do not add libraries.**

| Layer | Existing choice |
| --- | --- |
| UI | React 19, JSX, Vite 8 |
| Routing | React Router 7 — `RequireAuth` in `src/App.jsx` |
| HTTP | `fetch` via `src/api.js`. `request()` is private. Authenticated feature calls use `companyRequest` + `unwrapApiData`, same as other `*Api.js` modules |
| Session | `withAuth: true`; Bearer cookie `skillspan_token` when present, otherwise the server HttpOnly cookie. `credentials: 'include'` |
| Cache | `src/cache/cacheConfig.js` + `queryCache` |
| Learner settings styling | `profile-settings.css` (`ps-*` classes), not Tailwind for Settings/Profile |
| i18n | `useI18n()` + keys in `src/i18n/messages.js` (en/ar) |
| Tests | Vitest + Testing Library beside components |

### Patterns to mirror

- Settings shell: `src/components/learner/SettingsView.jsx` + `ProfileView.jsx` (`ps-segment`, save banners)
- Preference save loop (dirty → Save): `src/components/company/settings/CompanySettings.jsx` / `settingsApi.js`
- Invitation respond UX: `src/components/company/team/TeamInvitationPage.jsx` + `teamFormationApi.js`
- Feature API module: company `*Api.js` modules that call `companyRequest`

### Explicitly not for this story

- Do **not** put respond actions into `MessagesView` (inbox is read-only by contract).
- Do **not** reuse `TalentDiscoveryView.jsx` as the student privacy UI (it is a company-style prototype on `/talent`).
- Do **not** conflate Profile `visibility` (`public` \| `organization_only` \| `private`) with talent-discovery `company_visible`.

---

## 3. Locked product decisions

Implement against the OpenAPI names below. Remaining product questions stay FE defaults only where the spec is silent.

| Topic | Decision for FE |
| --- | --- |
| Company visibility field | OpenAPI PATCH uses **`company_visible`**, not `discoverable`. |
| Separate from Profile visibility | Keep talent visibility separate from Profile `visibility`. |
| Contact preference options | OpenAPI PATCH requires **`invitations_allowed`** and **`messages_allowed`** (booleans). |
| How student answers | OpenAPI POST body is `{ "response": "<string>" }`. Spec does **not** publish an enum. Live 422 rejects `accepted` / `declined`; live validation accepts `accept` and `decline`. FE sends those two values. No reply field: OpenAPI does not document one. |
| Record sections (AC-02) | Live PATCH validation requires `visible_sections.*` to be a **string** (section id). When `company_visible` is true, `visible_sections` is required and must contain at least one id. Turning visibility off clears stored sections to `[]`. Render the section list from GET `available_sections`. Do not hardcode a fixed list beyond what GET returns. |
| Default for new students (OQ-43) | Spec does not document the default. UI shows whatever GET returns. |

Consent copy: if GET returns bilingual consent text, display that. If it does not, use placeholder i18n keys until Legal/PO ships approved wording. Turning visibility **on** stays behind an explicit confirm step. OpenAPI PATCH accepts optional `consent_given` and `consent_version`.

---

## 4. API contracts

All paths below are registered in the published OpenAPI. OpenAPI `servers.url` is `/api`, so the documented `/v1/...` paths are called from this app as `/api/v1/...`. Auth: cookie or Bearer. Learner Profile and Talent Discovery tags.

Success envelope in this spec is usually `{ data: ... }`. Unwrap with `unwrapApiData`.

Documented errors:

- `401` Unauthenticated — `ErrorResponse`
- `403` Access denied or account inactive — `ErrorResponse`
- `404` Resource not found — invitation detail and respond
- `422` Validation failed — PATCH prefs/visibility and POST respond — `ValidationErrorResponse`

OpenAPI does **not** document `409` for these routes.

### 4.1 Talent visibility

Tag: **Learner Profile**

```
GET   /api/v1/profile/me/talent-visibility
PATCH /api/v1/profile/me/talent-visibility
```

**PATCH body (OpenAPI):**

| Field | Type | Required |
| --- | --- | --- |
| `company_visible` | boolean | yes |
| `visible_sections` | array of strings (live validation; OpenAPI listed array of objects) | required when `company_visible` is true (live 422; OpenAPI marked optional) |
| `consent_version` | string | no |
| `consent_given` | boolean | no |

**GET/PATCH 200 (OpenAPI):** `{ "data": { ...open object... } }`. Schema does not list property names.

**PATCH rules (FE):**

- Turning **on** requires consent confirmation in UI before PATCH. Send `company_visible: true`, `consent_given: true`, and a non-empty `visible_sections` list. Include `consent_version` when GET provided a current version. Block the PATCH in the UI if no section is selected.
- Turning **off**: PATCH `{ "company_visible": false }`. Server applies search exclusion.
- On success, re-read fields from the response `data` (or refetch GET).

**Errors:** 401 → existing session-expired flow; 422 → field errors under the form; 403 → access denied banner.

> Learner general profile remains `GET/PUT /api/v1/profile`. These talent routes are nested under `/api/v1/profile/me/...`. Company organization profile also uses `/api/v1/profile/me` without the nested suffix.

### 4.2 Contact preferences

Tag: **Learner Profile**

```
GET   /api/v1/profile/me/contact-preferences
PATCH /api/v1/profile/me/contact-preferences
```

**PATCH body (OpenAPI), both required:**

```json
{
  "invitations_allowed": true,
  "messages_allowed": true
}
```

**GET/PATCH 200 (OpenAPI):** `{ "data": { ...open object... } }`.

Company send path (US-COMP-07, not a student screen): `POST /api/v1/talent/candidates/{student}/contact`. OpenAPI request properties: `type` (string), `project_id` (integer). Documented 201 `data` fields: `id`, `student_id`, `candidate_name`, `message`, `status`, `type`, `created_at`. That is the **company** contact response, not the student invitation resource.

### 4.3 Talent invitations (student)

Tag: **Talent Discovery** (not Learner Profile)

```
GET  /api/v1/talent/invitations/me
GET  /api/v1/talent/invitations/{invitation}
POST /api/v1/talent/invitations/{invitation}/response
```

Path param name in OpenAPI is `invitation` (string). Query on the list: optional `page`, `per_page` (integers). GET list documents `401` / `403`. GET detail also documents `404`.

**GET list 200 (OpenAPI):**

```json
{
  "data": [ {} ],
  "meta": {
    "current_page": 0,
    "last_page": 0,
    "total": 0,
    "per_page": 0
  }
}
```

`data[]` items are open objects. OpenAPI does not publish invitation property names.

**GET detail 200 (OpenAPI):** `{ "data": { ...open object... } }`. Documented errors include `404`.

**POST respond body (OpenAPI):**

```json
{ "response": "accept" }
```

`response` is a required string. Documented errors: 401, 403, 404, 422. Success 200 returns open `data`.

| Status | FE behaviour |
| --- | --- |
| 200 | Update local state from returned `data` or refetch detail/list |
| 404 / 403 | Not-found / inaccessible UI (same idea as team invite) |
| 422 | Show message; keep pending controls |
| 409 | **Not documented** for this route. If a live 409 appears, reload detail |

**Idempotency:** OpenAPI does not document `Idempotency-Key` on this POST. Do not send it unless backend confirms.

Empty list is a valid 200 (`data: []`). Build list/detail/respond against this envelope. Render only keys that exist on each invitation object.

`unwrapApiData` returns `payload.data`, which for the list is the invitation array and drops `meta`. Keep the list envelope, or reuse `normalizePage` from `src/components/company/projects/api/shared.js`.

### 4.4 Notifications

- Existing Notification schema documents `link` as a nullable string. OpenAPI does **not** give the talent-invitation `link` format.
- FE does not invent notifications.
- Existing APIs: `getNotifications`, `markNotificationRead`, unread count in `api.js` / `AppLayout`.
- Deep-link handling still needs `AppLayout.handleNotificationClick` to navigate nested paths, because current code treats `notif.link` as a nav key.

### 4.5 OpenAPI gaps (do not invent)

These are unpublished in the spec. Implementation reads them from live responses when present:

- Property names inside talent-visibility GET `data`
- Property names inside contact-preferences GET `data`
- OpenAPI listed `visible_sections` as objects; live 422 requires string ids
- Live 422 requires non-empty `visible_sections` when `company_visible` is true; turning visibility off stores `visible_sections: []`
- Property names of invitation list/detail objects — live GET returns `id`, `company_name`, `project_title`, `message`, `status`, `response`, `can_respond`, `sent_at`, `responded_at`
- Allowed `response` enum values — live validation accepts `accept` and `decline`; `accepted` and `declined` return 422
- Notification `link` path for a talent invitation
- `409` / `INVITATION_ALREADY_ANSWERED`

---

## 5. Files

### Create

| File | Role |
| --- | --- |
| `src/components/learner/talentPrivacyApi.js` | Endpoints, normalizers, get/patch visibility & prefs, list/get/respond invitations |
| `src/components/learner/PrivacyVisibilitySection.jsx` | `company_visible` toggle, section checklist from GET, consent confirm, version/timestamp when present |
| `src/components/learner/ContactPreferencesSection.jsx` | Invitations / messages toggles + save |
| `src/components/learner/TalentInvitationsView.jsx` | Invitation history list (AC-09) |
| `src/components/learner/TalentInvitationPage.jsx` | Detail + accept/decline (clone flow from `TeamInvitationPage`) |
| `src/components/learner/__tests__/PrivacyVisibilitySection.test.jsx` | Visibility / consent UI |
| `src/components/learner/__tests__/ContactPreferencesSection.test.jsx` | Prefs PATCH |
| `src/components/learner/__tests__/TalentInvitationPage.test.jsx` | Respond body + 404 |
| `src/components/learner/__tests__/talentPrivacyApi.test.js` | Paths and payloads |

### Modify

| File | Change |
| --- | --- |
| `src/components/learner/SettingsView.jsx` | Mount Privacy + Contact sections (server-backed; distinct from “Saved on this device” appearance block) |
| `src/components/learner/profile-settings.css` | Consent box, section checklist, invitation list rows under `ps-*` / small additive classes |
| `src/components/learner/LearnerWorkspace.jsx` | Optional `view === 'talent-invitations'` → list inside AppLayout shell |
| `src/navRoutes.js` | e.g. `talent-invitations: '/talent-invitations'` |
| `src/App.jsx` | Routes: `/talent-invitations` (list, auth), `/talent-invitations/:id` (detail, auth, lazy) |
| `src/components/dashboard/AppLayout.jsx` | Fix `handleNotificationClick`: if link is a full internal path (contains `/` beyond a nav key), `navigate(internalLink)` instead of `go(cleanKey)` only |
| `src/cache/cacheConfig.js` | CACHE_RULES + INVALIDATION_MAP for the nested profile routes and `/talent/invitations...`. Existing `/api/v1/talent/{id}` rule does not cover `/talent/invitations/me` |
| `src/i18n/messages.js` | EN/AR keys for privacy, contact prefs, invitations, consent, errors |
| `src/components/learner/__tests__/SettingsView.test.jsx` | Assert new sections render |
| `src/api.js` | Prefer `talentPrivacyApi.js` + `companyRequest`. `/api/v1/profile*` and `/api/v1/talent*` already participate in session handling |

### Do not treat as the student solution

| File | Note |
| --- | --- |
| `src/components/learner/TalentDiscoveryView.jsx` | Company prototype; out of scope to redesign here |
| `src/components/learner/MessagesView.jsx` | Keep read-only |
| `src/components/learner/ProfileView.jsx` | Keep general `visibility`; add a short hint linking to Settings privacy if useful (optional, low priority) |

---

## 6. Implementation tasks (ordered)

### Phase A — API module and cache

1. Add `talentPrivacyApi.js` with:
   - `TALENT_PRIVACY_ENDPOINTS` matching §4 exactly
   - `normalizeTalentVisibility`, `normalizeContactPreferences`, `normalizeTalentInvitation`
   - `getTalentVisibility` / `patchTalentVisibility`
   - `getContactPreferences` / `patchContactPreferences`
   - `getMyTalentInvitations` / `getTalentInvitation` / `respondToTalentInvitation`
2. Call `companyRequest`. Use `unwrapApiData` for single-resource `{ data }` payloads. For `GET .../invitations/me`, keep `data` + `meta` (see §4.3). Do not invent GET/invitation keys; map only documented or actually returned fields.
3. Update `cacheConfig.js`:
   - Rules: `GET .../profile/me/talent-visibility`, `.../profile/me/contact-preferences` → tags `profile`, `talent-privacy` (short `staleTime`).
   - Rules: `GET .../talent/invitations/me`, `.../talent/invitations/{invitation}` → tag `talent-invitations`.
   - Invalidation:
     - PATCH talent-visibility → `profile`, `talent-privacy`, `talent`, `talent-lists`, `talent-funnel`
     - PATCH contact-preferences → `profile`, `talent-privacy`
     - POST invitation response → `talent-invitations`, `notifications`, `talent-funnel`

### Phase B — Settings: Privacy & Visibility + Contact preferences

4. Build `PrivacyVisibilitySection`:
   - Load on mount; loading / error / retry.
   - Toggle `company_visible`; when enabling, show consent text + Confirm before PATCH (`consent_given: true`).
   - Section checklist from the GET section list when the payload provides one.
   - Show consent version + granted timestamp when those fields are present (AC-05).
5. Build `ContactPreferencesSection`: two toggles for `invitations_allowed` and `messages_allowed`; Save when dirty.
6. Embed both in `SettingsView` below appearance (or as labeled cards). Server sections must **not** use the “Saved on this device” badge.
7. Extend `profile-settings.css` for consent panel and checklist (RTL via existing `html[dir]` tokens).
8. Add i18n keys (en + ar) for all new copy.

### Phase C — Invitations UI

9. `TalentInvitationsView`: list from `GET .../invitations/me` with `page` / `per_page`; empty / loading / error; row → detail route. Show a status badge only when the item includes a status field.
10. `TalentInvitationPage`: `loading` \| `ready` \| `notfound` \| `error`; Accept / Decline posting `{ response: "accept" \| "decline" }`; Decline confirm dialog; 404 notfound; 422 message.
11. Wire routes in `App.jsx` + `navRoutes.js`; mount list via `LearnerWorkspace` or a dedicated route element wrapped in AppLayout.
12. Entry points: Settings link “Invitations”, notification deep link, optional messages cross-link (text only, no actions in MessagesView).

### Phase D — Notification deep links

13. Fix `AppLayout.handleNotificationClick`:
    - `safeRedirect(notif.link)` → if path matches a `NAV_ROUTES` key, `go(key)`; else `navigate(path)` for nested paths such as `/talent-invitations/{invitation}` and existing `/team-invitations/{id}`.
14. Use the notification `link` the backend actually sends. OpenAPI does not specify the talent-invitation format.

### Phase E — Tests

15. API module: confirmed paths, PATCH/POST bodies, unwrap.
16. Privacy section: enable requires confirm; off PATCHes `company_visible: false`.
17. Contact prefs: dirty save payload `{ invitations_allowed, messages_allowed }`.
18. Invitation page: accept/decline POST body; 404 notfound; 422 keeps controls.
19. Settings smoke: sections present.
20. Optional: notification click navigates to invitation path (AppLayout test if feasible).

---

## 7. High-level flow

```mermaid
flowchart LR
  settings[Settings_Privacy_Contact]
  invList[TalentInvitationsView]
  invDetail[TalentInvitationPage]
  apiMod[talentPrivacyApi]
  laravel[Laravel_api_v1]
  notif[AppLayout_notifications]

  settings --> apiMod
  invList --> apiMod
  invDetail --> apiMod
  apiMod --> laravel
  notif -->|deep_link| invDetail
```

---

## 8. Routing map (target)

| Path | Auth | View |
| --- | --- | --- |
| `/settings` | `RequireAuth` | `SettingsView` + Privacy + Contact |
| `/talent-invitations` | `RequireAuth` | `TalentInvitationsView` in learner shell |
| `/talent-invitations/:id` | `RequireAuth` | `TalentInvitationPage` in learner shell |
| `/team-invitations/:id` | unchanged | Project team invites (US-MATCH-04) — **different** resource |

---

## 9. Dependencies and out of scope

### Depends on

- **US-PORT-01** (Sprint 5): which record sections exist and can be toggled.
- **US-COMP-07**: company sends invitation → creates notification + invitation row (`POST /api/v1/talent/candidates/{student}/contact`).
- Backend: versioned consent storage (AUTH-08), enforcement in talent search/summary/lists/contact (BR-PORT-06, COMP-05).

### Out of scope for this FE story

- Company search ranking UI (US-COMP-05).
- Candidate summary / compare (US-COMP-06).
- Company shortlists / contact dialog (US-COMP-07) — already partially built; only consumes student prefs via API.
- Rewriting learner `/talent` prototype.
- Changing general Profile visibility enums.
- Creating notifications on the client.

---

## 10. Definition of done (frontend)

- [ ] Privacy & Visibility controls in Settings (AC-01, AC-02, AC-05), using `company_visible`.
- [ ] Contact preferences in Settings (AC-06), using `invitations_allowed` and `messages_allowed`.
- [ ] Invitation list + detail + accept/decline (AC-08, AC-09) on the confirmed Talent Discovery paths.
- [ ] Notification deep link opens invitation detail when `link` is an in-app path (AC-07).
- [ ] `talentPrivacyApi.js` wired to the OpenAPI `/api/v1` paths; cache invalidation in place.
- [ ] EN/AR strings; RTL layout verified on Settings and invitation pages.
- [ ] Vitest coverage for API payloads and critical UI paths.
- [ ] No new npm dependencies.
- [ ] Integrated against Laravel staging.

---

## 11. OpenAPI confirmation result

Checked against the published SkillSpan OpenAPI:

1. Paths: **confirmed** — `/api/v1/profile/me/talent-visibility`, `/api/v1/profile/me/contact-preferences`, `/api/v1/talent/invitations/me`, `/api/v1/talent/invitations/{invitation}`, `/api/v1/talent/invitations/{invitation}/response`.
2. Visibility PATCH field: **`company_visible`**. GET property names: **not published**.
3. Default for new students (OQ-43): **not published**.
4. `GET` invitation by id: **confirmed**.
5. Respond body: required string `response`. Live enum: `accept` \| `decline`. Optional `reply`: **not published**.
6. Notification `link` format for talent invitations: **not published**.
7. Already-answered `409`: **not published**. Documented invitation errors are 401 / 403 / 404 / 422.
