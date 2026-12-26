# Plan: US-REL-01 — Security & Privacy Hardening (frontend part)

**Story:** US-REL-01 (Sprint 6)  
**Source:** [docs/sprint-6.md](./sprint-6.md) §15  
**Contract source:** SkillSpan OpenAPI export `docs/docs.json` (local and gitignored, exported 24 Dec 2026), read with targeted lookups only. Live observations come from the US-COMP-07 API check on 24 Dec 2026 ([plan-US-COMP-07.md](./plan-US-COMP-07.md) §13).  
**Scope:** Frontend only. Backend, DevOps, and QA tasks are listed as hand-offs and are not done in this repo.  
**Status:** Partly implemented (24 Dec 2026). Everything that needs no backend, DevOps, or QA answer is done. See §13 for what changed, where the code differs from this plan, and what is still open.

The sprint gives the frontend two tasks:

1. Remove any client-only permission checks that hide a missing backend check.
2. Review output encoding and CSRF handling.

Several acceptance criteria also have a frontend side: login lockout feedback (AC-02), secrets in this repository (AC-04), XSS and upload handling (AC-05), fields the browser keeps (AC-07), and privacy flows (AC-08). This plan covers those parts as well.

**The frontend is not a trust boundary (BR-04).** Every route guard, hidden button, and permission flag in React is a UX convenience. The backend must deny each action on its own. This plan lists every client-side gate so that QA can check that a backend denial stands behind it.

**This repository is public** (`github.com/SkillSpan/Front-end` opens without signing in). Anything committed here is published. That includes `.env` values, exported API docs, test reports, and credentials in handoff notes.

Do not invent error codes, header names, lockout numbers, or routes that neither `docs.json` nor a live response confirms. Where they disagree, this plan records both.

---

## 1. Goal and acceptance criteria

### Goal

Before release, the frontend sends authenticated requests only in the way the backend expects (HttpOnly cookie, trusted origin, `X-Requested-With`). It keeps only the personal data it needs in the browser. It renders server and user content without executing it. And it never acts as the only guard for a protected action.

### Acceptance criteria (frontend ownership)

| ID | Criterion | Frontend responsibility |
| --- | --- | --- |
| AC-01 | Authorization matrix tests pass for all roles and direct API attempts (TC-02) | Backend + QA. FE provides the inventory of client-side gates (§2.2) so QA can test the backend denial behind each one. FE gates stay UX only. |
| AC-02 | Failed login protection works (TC-20) | Backend enforces it. FE shows a clear lockout message with the wait time on 429, disables submit while locked, and never retries a login automatically. |
| AC-03 | Security scan and TLS report shows no open critical / high finding | DevOps. FE: the hosting config for this app (`vercel.json`) sets no security headers. Propose them (§7 Phase E). DevOps decides. |
| AC-04 | No secrets are in the repository | FE repo check done for this plan (§2.3). Keep `.env` and `docs/docs.json` untracked. DevOps adds secret scanning to CI. |
| AC-05 | Upload, injection, and XSS tests pass | FE output-encoding review (§2.1, §2.3). Allow-list link targets. Client upload checks mirror the docs, are UX only, and the server 413 / 422 is shown. |
| AC-06 | Sensitive events are audited and the audit log cannot be edited through the API | Backend. FE posts no client-side audit events. |
| AC-07 | Only purpose-relevant fields cross services | FE trims what it keeps in the readable `skillspan_user` cookie, sends credentials only to the API origin, and does not log payloads. |
| AC-08 | Consent, export, deletion, and account-closure flows pass | FE surfaces exist for talent visibility, contact preferences, professional-record export and visibility, and company deactivation. A learner account-closure / deletion route is **not in the docs** (§2.3 gap 12). FE does not build one until the backend publishes it. |
| AC-09 | The pre-release security and privacy risk review is recorded | Team. This plan's findings feed that review. |

---

## 2. What already exists

Inspected: `src/api.js`, `src/utils/cookies.js`, `src/utils/safeUrl.js`, `src/utils/safeRedirect.js`, `src/utils/safeContent.jsx`, `src/utils/jwt.js`, `src/App.jsx`, `src/components/auth/Login.jsx`, `src/components/company/CompanyLogin.jsx`, `src/components/company/notifications/CompanyNotifications.jsx`, `src/components/company/settings/settingsApi.js`, `src/components/evidence/lib/evidenceApi.js`, `src/components/evidence/lib/evidenceMeta.js`, `src/components/evidence/ReviewerDashboard.jsx`, `src/components/evidence/EvidenceStatus.jsx`, `src/components/learner/RecommendationsView.jsx`, `src/components/learner/RoadmapLearningPanel.jsx`, `src/components/skillmatrix/SkillMatrix.jsx`, `src/config.js`, `index.html`, `vercel.json`, `vite.config.js`, `.env.example`, `.gitignore`, and git history for committed env files.

### 2.1 Ready (keep, do not rebuild)

| Piece | What it does today |
| --- | --- |
| One HTTP client | Every API call goes through `src/api.js` with `credentials: 'include'`. `rawRequest` adds `X-Requested-With: XMLHttpRequest` to every request. The XHR upload helper adds it too. |
| HttpOnly session | Live login on 24 Dec 2026 answered `auth_mode: "http_only_cookie"`, set the `skillspan_auth` cookie, and returned **no** token in the body. |
| 401 handling | A 401 on a `withAuth` request runs `clearSession()` (cookies + query cache) and the session-expired takeover. |
| Cookie attributes | Cookies the app writes use `SameSite=Strict`, `Path=/`, and `Secure` on HTTPS (`utils/cookies.js`). |
| No HTML injection | No `dangerouslySetInnerHTML`, `innerHTML`, `insertAdjacentHTML`, `document.write`, `eval`, or `new Function` anywhere in `src/`. Assistant replies use `SafeBoldText`, which splits on `**` and lets React escape every segment. |
| External links | Every `target="_blank"` carries `rel="noreferrer"` or `"noopener noreferrer"`. Evidence URLs pass through `safeExternalUrl(..., { httpsOnly: true })` in `evidenceApi.js`. Recommendations open with `window.open(href, "_blank", "noopener,noreferrer")` after `safeExternalUrl`. Roadmap resource links require `https://`. |
| Login redirect | `safeRedirect` accepts only same-origin paths for the organization login `redirect_url`. |
| JWT decode | `decodeJwtPayloadUnsafe` only prefills the Google profile in registration (display). It is not used for authorization. |
| Upload checks match the docs | Company proof file: 5 MB, pdf/jpg/jpeg/png (`config.js`), the same as the docs `proof_file`. Evidence file: 10 MB, pdf/jpg/jpeg/png/webp (`evidenceMeta.js`), the same as the docs `evidence_file`. |
| Preview data is build-gated | Mock workspaces render only when `VITE_COMPANY_PREVIEW` / `VITE_DEMO_MODE` is `'true'` at build time. |
| No client-side ownership filtering | No screen filters records by `user.id === …` to hide other people's data. Visibility comes from the server. |

### 2.2 Client-side gates (UX only; each needs a backend denial)

| Gate | Where | What it checks | Backend denial that must exist | Docs evidence |
| --- | --- | --- | --- | --- |
| `RequireAuth` | `App.jsx` | `isAuthenticated()`: true when the **readable, client-writable** `skillspan_user` cookie exists | Every protected route answers 401 without a valid `skillspan_auth` session | 198 of 220 operations declare `cookieAuth` / `bearerAuth`. Every FE-called route that matched a docs path lists 401 and/or 403, except the public reference routes and `resend-otp` (see §12 item 11). |
| `RequireCompanyAuth` | `App.jsx` | `authUser.organizations.length > 0` from the same cookie | Company / talent / organization routes answer 403 to a learner account | 401 / 403 are published on those routes, but a learner-account 403 is not described per route. QA must run it with a learner account (TC-02). |
| `/review` reviewer workspace | `App.jsx:492` | `RequireAuth` only. **Any signed-in learner or company user can open the reviewer UI.** | `PUT /api/v1/evidence/{id}/review` answers 403 to non-admins | Docs 403: “Forbidden — the account is not an administrator.” Not verified live. |
| Company permission flags | `quickLinks.js`, `ApplicationDetail.jsx`, `App.jsx`, `companyDashboardApi.js` | `permissions.can_publish_projects`, `can_view_projects`, `can_review_applications`, `can_manage_profile` from `GET /company/dashboard` | The matching project / application / profile mutations answer 403 when the flag is false | Flags are server-sent. QA checks the mutations. |
| Organization verification | `CompanyLayout.jsx`, `companyDashboardApi.js` | `verification_status` pending / rejected → `/company/pending` | Login and company routes refuse pending / rejected organizations | Docs: `POST /auth/login/organization` “blocks accounts whose organization is still pending or rejected”. |
| Contact gate | `CandidateSummary.jsx` | `contactable === false` disables invite / message | `POST /talent/candidates/{student}/contact` re-checks consent and preferences | Covered by US-COMP-07 / US-COMP-08 plans. |

### 2.3 Gaps against the docs and live behaviour

| # | Gap | Evidence |
| --- | --- | --- |
| 1 | **Personal data in a readable cookie.** `saveSession` writes the whole login `user` plus `organizations` into the JS-readable `skillspan_user` cookie for 7 days. | Live login body (24 Dec 2026): user `email`, `phone`, `google_id`, `roles` (with pivots), timestamps; organization `contact_email`, `contact_phone`, `address`, `postal_code`, `verified_by`. Screens read only `id`, `name`, `full_name`, `email`, `organizations`, and a few learner display fields (`role_title`, `career_role*`, `readiness*`). |
| 2 | **Bearer token kept in the browser.** If a login body contains `token`, `saveSession` stores it in the readable `skillspan_token` cookie and sends it as `Authorization: Bearer`. | Docs `bearerAuth`: “for non-browser clients … Login responses expose the token only when `AUTH_COOKIE_EXPOSE_TOKEN` is enabled; browser sessions use `cookieAuth`.” Live login returned no token, so production behaviour depends on that server flag. |
| 3 | **Credentials can go to a foreign host.** `downloadCompanyDocument(url)` fetches an absolute URL from the payload as-is, with `credentials: 'include'`, and adds `Authorization: Bearer` when a token cookie exists. | `src/api.js` around `downloadCompanyDocument`. `fetchProfileAvatarUrl` and the XHR upload only target `API_BASE_URL`, which is fine. |
| 4 | **Unchecked notification links.** Company notifications render `href={n.link}` and call `onNavigate(n.link)` with the server value. | `CompanyNotifications.jsx` lines ~230 and ~251. Middle-click or “open in new tab” follows the raw `href`. |
| 5 | **419 is not handled.** A 419 falls through to the generic error and shows the raw server text (English, also on Arabic screens). It does not clear the session, which is correct. | Live: `POST /api/v1/talent/lists` without a trusted origin → 419 `CSRF_ORIGIN_MISMATCH`, “The request origin could not be verified.” See §4.1. |
| 6 | **419 under-documented.** Docs publish 419 (“Browser origin is not trusted.”) only on `POST /auth/login`, `/auth/login/google`, and `/auth/login/organization`. Live, a talent-lists POST also returns 419, so every cookie-authenticated mutation can. The code `CSRF_ORIGIN_MISMATCH` appears nowhere in the docs. | `docs.json` search: “419” → 3 operations, “CSRF” → 0. |
| 7 | **No lockout UX.** `Login.jsx` / `CompanyLogin.jsx` show `err.message` for every failure. There is no 429 case, and `rawRequest` does not expose `Retry-After`. | Docs `POST /auth/login`: “After 5 failed attempts the caller is locked out for 5 minutes (HTTP 429 with Retry-After). Throttled to 20 requests per minute.” `login/organization` publishes 429. `login/google` does not. The 429 body has a description only (“Too many login attempts.”) and no schema. |
| 8 | **`request_id` dropped.** `ErrorResponse` publishes `success, message, code, request_id, details`. The client error object keeps `status, message, errors, code, details` and loses `request_id`. | Not a vulnerability. Keeping it helps support and incident tracing (also US-REL-05 BR-04). |
| 9 | **Payload logged to the console.** `SkillMatrix.jsx:457` logs the raw `/skills/taxonomy` response. | The only `console.log` in `src/`. |
| 10 | **Evidence ownership: code and docs disagree.** A comment in `api.js` says `GET /api/v1/evidence/{id}` has “no ownership/role check server-side”. | Docs: “Administrators can access any evidence record. Other users can only access evidence that belongs to their own student profile … another learner's record is indistinguishable from” missing (404). **Not verified live in this pass.** QA must test it (TC-02). Fix or delete the comment after that. |
| 11 | **No security headers on the frontend host.** `vercel.json` has only a SPA rewrite. `index.html` has no CSP meta. | DevOps owns headers (§15 DevOps tasks), but the config file lives in this repo. |
| 12 | **No learner account closure / deletion route.** AC-08 and BR-09 need one. | Docs search for export / delete / close / deactivate / consent / account found only: `GET /learner/professional-record/export` (`text/html`), `PUT /learner/professional-record/visibility`, `GET/PATCH /profile/me/talent-visibility`, `GET/PATCH /profile/me/contact-preferences`, `POST /organizations/{organization}/deactivate` (optional `{ reason }`), and admin-only deactivate routes. |
| 13 | **Production origin unknown.** Mutations pass only from a trusted origin. `http://localhost:5173` is trusted (live check and `vite.config.js` comment). The API's own origin `https://skillspan.alwaysdata.net` is **not**. | The production frontend domain is not recorded anywhere in this repo. If it is missing from the backend list, every create / update / delete answers 419 in production. |
| 14 | **Public-repo hygiene.** `vitest-otp.json` is a committed Vitest run report (UTF-16). No secret was found in it, but it is build output. Git history: `.env` was committed in `7dbc92e` (2026-08-23) and `25e8302` (2026-09-13) and removed in `31aec54`. It only ever contained `VITE_GOOGLE_CLIENT_ID`. | An OAuth client ID is public by design (the browser receives it). No high-signal secret patterns (`sk-`, `AIza…`, private keys, `ghp_`) were found in history. `BACKEND_OTP_VERIFY_CONTRACT.md` contains a sample password (`NewPassword123!`) in a request example. Confirm it is not a real account's password. |
| 15 | **Upload limits partly undocumented.** Docs publish limits for `proof_file` and `evidence_file` only. `company/profile/logo`, `profile/avatar`, `company/profile/documents`, and `projects/{project}/submissions` have no size / type text. No operation documents 413. | FE reuses the 5 MB company-document limit on profile documents. Keep FE checks as UX only. Show the server 413 / 422 when they disagree. |

---

## 3. Stack and architecture constraints

Stick to the existing app. **Do not add libraries.** That means no DOMPurify, no CSP plugin, no new HTTP client. React's text escaping, `safeExternalUrl`, and `safeRedirect` are the tools.

| Layer | Existing choice |
| --- | --- |
| HTTP | `src/api.js` `rawRequest` / `request` / `companyRequest`, native `fetch`. One XHR helper for upload progress. No axios. |
| Session | HttpOnly `skillspan_auth` (server). Readable `skillspan_user` (client display state). `skillspan_token` only if the server exposes a token. |
| URL safety | `src/utils/safeUrl.js` (`safeExternalUrl`), `src/utils/safeRedirect.js` |
| Rendering | JSX text only. `SafeBoldText` for assistant bold. |
| i18n | Company copy: `sprint4Messages.js` (`en` + `ar`). Learner copy: `src/i18n`. `Login.jsx` and `CompanyLogin.jsx` currently use hard-coded English strings. Arabic for the auth screens belongs to US-REL-03 (TC-17), so do not build a new i18n system here. |
| Tests | Vitest + Testing Library. API unit tests stub `fetch` (pattern in `src/__tests__/`). |

React talks only to Laravel `/api/v1`. Do not call FastAPI. Do not call `/v1/setup/*` or `/v1/internal/*` from the browser.

UI quality: follow architecture §5b. Lockout, origin-rejected, and blocked-link states need readable copy, even spacing, and working RTL on the screens that already support Arabic.

---

## 4. API contracts

### 4.1 Session and CSRF (docs + live)

Docs `components.securitySchemes`:

- `cookieAuth`: HttpOnly cookie `skillspan_auth` “set by a successful login. Browsers send it automatically … **State-changing requests must also include `X-Requested-With: XMLHttpRequest` and a trusted `Origin`.**”
- `bearerAuth`: Sanctum token “for non-browser clients … exposed only when `AUTH_COOKIE_EXPOSE_TOKEN` is enabled; browser sessions use `cookieAuth`.”
- No global `security`. 198 of 220 operations declare their own.
- No `XSRF-TOKEN`, `X-XSRF-TOKEN`, or `/sanctum/csrf-cookie` flow is documented (0 hits).

**Live, 24 Dec 2026.** A company session cookie was sent with `POST /api/v1/talent/lists` and body `{}`. A 422 means the request passed the CSRF check and failed validation, so nothing was created.

| Extra headers sent | Status |
| --- | --- |
| `Origin: http://localhost:5173` | 419 `CSRF_ORIGIN_MISMATCH` |
| `Origin: http://localhost:5173` + `X-Requested-With: XMLHttpRequest` | 422 (CSRF passed) |
| same + `Referer` + `Sec-Fetch-Site: cross-site` | 422 (CSRF passed) |
| `Origin: https://skillspan.alwaysdata.net` + `X-Requested-With` | 419 |
| `Referer: http://localhost:5173/…` + `X-Requested-With`, no `Origin` | 419 |

So the backend's CSRF defence is a **trusted-origin check plus the `X-Requested-With` header**. No CSRF token is involved. The browser sets `Origin` itself, and the app already sends `X-Requested-With` on every request, so the frontend has nothing to add for valid origins. Its job is to:

- keep `X-Requested-With` on every state-changing request, including any new upload helper;
- show a clear message on 419 instead of raw server text;
- never retry a 419 automatically, and never treat it as a 401 (do not clear the session);
- get the production origin onto the backend's trusted list (gap 13).

Not tested live: a GET from an untrusted origin, CORS preflight answers for an untrusted origin, and API response security headers. Those are QA / DevOps checks.

### 4.2 Login throttling and lockout

```
POST /api/v1/auth/login                 200, 415, 419, 422, 429
POST /api/v1/auth/login/organization    200, 415, 419, 422, 429
POST /api/v1/auth/login/google          200, 415, 419, 422        (no 429 published)
```

Docs (`/auth/login`): “After 5 failed attempts the caller is locked out for 5 minutes (HTTP 429 with Retry-After). Throttled to 20 requests per minute.” The 429 has a description (“Too many login attempts.”) and **no body schema**, so the body's `message` / `code` are unconfirmed. Do not test this live on a real account, because it locks the account for 5 minutes. QA runs TC-20 on a test account and records the 429 body here.

FE reads the `Retry-After` header when present (seconds). If it is absent, show the lockout message without a countdown. Do not hardcode “5 minutes” in the UI.

### 4.3 Error envelope

`ErrorResponse`: `success`, `message`, `code`, `request_id`, `details`. `ValidationErrorResponse`: `message`, `errors`. The client keeps `status, message, errors, code, details` today. Add `request_id` (and `retryAfter` for 429) without changing existing fields.

### 4.4 Routes referenced by this story

| Route | Docs | FE use |
| --- | --- | --- |
| `GET /api/v1/evidence/{id}` | 200, 401, 404, 422. Ownership in the query (others → 404) | `getEvidenceById`. The code comment contradicts the docs (gap 10). |
| `PUT /api/v1/evidence/{id}/review` | 200, 401, 403 (non-admin), 404, 422 | `reviewEvidence` from `/review` |
| `GET /api/v1/learner/professional-record/export` | 200 `text/html`, 401, 403 | Professional record export |
| `GET/PATCH /api/v1/profile/me/talent-visibility` | 200, 401, 403 (+422 on PATCH) | US-COMP-08 settings |
| `GET/PATCH /api/v1/profile/me/contact-preferences` | 200, 401, 403 (+422 on PATCH) | US-COMP-08 settings |
| `POST /api/v1/organizations/{organization}/deactivate` | 200, 401, 403, 404, 422. Optional body `{ reason: string }` | Company settings `deactivateAccount` sends `{ reason }`. Matches. |
| `POST /api/v1/auth/logout`, `/auth/logout-all` | 200, 401 | `clearSessionAndRevoke`, `logoutAllDevices` |

**Public operations (no `security`, 22):** register / verify / OTP / login / forgot / reset / check-email, reference lists, `/v1/r/{token}`, `/v1/verify/{reference}`, `/v1/_pulse/{token}`, and three that the browser must never call:

- `POST /v1/setup/create-admin`, `POST /v1/setup/create-mentor`: “Disabled by default”, gated by `X-Internal-Secret`.
- `GET /v1/internal/baseline-items`: server-to-server, returns assessment items **with correct answers**, gated by `X-Internal-Secret`.

These are backend items. Hand-off: confirm they are disabled or unreachable in production and that the secrets are not shipped in any frontend env.

### 4.5 Unpublished or unconfirmed for this story

| Item | Status |
| --- | --- |
| 419 on non-login mutations | Seen live. Not in docs. Ask the backend to publish it. |
| `CSRF_ORIGIN_MISMATCH` code | Seen live. Not in docs. FE treats any 419 the same, whatever the code. |
| Production trusted origins | Unknown. Ask the backend (gap 13). |
| 429 login body | Description only. Record it after the QA TC-20 run. |
| `Retry-After` format | Docs name the header but not the format. Handle seconds. Ignore anything unparseable. |
| `AUTH_COOKIE_EXPOSE_TOKEN` in production | Unknown. Live login had no token. Ask the backend to confirm it is off for browser logins. |
| Evidence-by-id ownership | Docs say enforced. A code comment says it is not. QA verifies. |
| Learner account closure / deletion | No route. Product / backend gap. |
| Frontend security headers | None today. DevOps decision. |

### 4.6 FE rules

- All state-changing requests go through `rawRequest` or the XHR helper, both of which send `X-Requested-With`. No other `fetch` may mutate.
- Credentials (`Authorization`) go **only** to `API_BASE_URL`'s origin. A payload URL on another origin is opened as a plain link or refused. It is never fetched with credentials.
- Do not store an auth token in browser-readable storage. The session lives in the HttpOnly cookie.
- Keep only the fields screens actually read in `skillspan_user`. Never put a token, phone, address, postal code, or a Google ID there.
- Render server and user text as JSX text. No HTML injection APIs. Links from payloads go through `safeExternalUrl` (external) or `safeRedirect` (internal) before reaching `href`, `navigate`, or `window.open`.
- 401: the existing session-expired flow. 403: the server message. 419: origin-rejected copy, keep the session, no auto-retry. 429: lockout copy with `Retry-After`.
- Client upload checks are UX only. Always show the server 413 / 422.
- No payload logging in `src/` (tests may log).
- Client gates (§2.2) stay as UX. Never remove a backend call because a client gate “already covers it”.

---

## 5. UI states

| State | When | UI |
| --- | --- | --- |
| Session expired | 401 on a `withAuth` call | Existing session-expired takeover |
| Forbidden | 403 | Server message in the screen's existing error area |
| Origin rejected | 419 on any request | Inline error: the page could not be verified, refresh and try again (EN; AR where the screen supports it). Session kept. No retry loop. |
| Login locked | 429 on login / organization login | Lockout message. If `Retry-After` is present, show the remaining time and keep submit disabled until it ends. |
| Login throttled, no header | 429 without `Retry-After` | Lockout message without a countdown. Submit enabled again after the user waits (no timer invented). |
| Upload rejected by server | 413 / 422 on upload | Server message beside the file field. The file input is kept. |
| Unsafe document URL | Document download URL is on another origin | Plain “cannot open this file” error. No request sent. |
| Unsafe notification link | `n.link` fails `safeRedirect` | Notification renders without a link (text only). Click marks it read only. |
| Reviewer page, non-reviewer | `/review` opened by a learner / company account | Decision pending (Q3). Until then, the backend 403 on decide is shown in the existing decision error box. |

---

## 6. Files

### Create

| File | Purpose |
| --- | --- |
| `src/__tests__/securityHardening.test.js` | Client-level tests: 419 mapping, 429 `retryAfter`, Authorization only to the API origin, trimmed user cookie. |

### Modify

| File | Change |
| --- | --- |
| `src/api.js` | `saveSession`: store a minimal user (§4.6). Stop writing `skillspan_token` once the backend confirms Q2. `rawRequest`: add `requestId`, `retryAfter`, and an `originRejected` flag for 419 to the thrown error. `downloadCompanyDocument`: refuse other origins and never attach credentials to them. Fix or delete the evidence-ownership comment after the QA result (gap 10). |
| `src/components/auth/Login.jsx` | 429 lockout state with optional countdown. 419 copy. |
| `src/components/company/CompanyLogin.jsx` | Same as `Login.jsx` for organization login. |
| `src/components/company/notifications/CompanyNotifications.jsx` | Pass `n.link` through `safeRedirect` (internal) before `href` / `onNavigate`. Render without a link when unsafe. |
| `src/components/skillmatrix/SkillMatrix.jsx` | Remove the raw payload `console.log`. |
| `src/App.jsx` | `/review`: apply the Q3 decision (server-role gate as UX, or remove the route). |
| `src/components/company/sprint4Messages.js` | Company copy for 419 / origin-rejected and unsafe link (`en` + `ar`). |
| `src/i18n/*` | Learner copy for 419 where learner screens show API errors. |
| `.gitignore` | Add `vitest-*.json` (test reports). Then stop tracking `vitest-otp.json` with `git rm --cached` in a reviewed commit. |
| `vercel.json` | **Only after DevOps agrees:** security headers (§7 Phase E). |
| Existing auth / company tests | Update any test that asserts the old full-user cookie or a token cookie. |

### Do not treat as the US-REL-01 solution

| Item | Note |
| --- | --- |
| Hiding more buttons | Client gates are UX. The fix for a missing backend check is a backend change plus a QA test. |
| A new sanitizer library | Not needed. No HTML is injected. |
| Building learner account deletion | No route in the docs (gap 12). |
| Admin screens | They live in the Laravel admin panel. Not this repo. |
| TLS, rate limits, audit storage | Backend / DevOps. |

---

## 7. Implementation tasks (ordered)

### Phase A — Session and CSRF

1. Inventory every read of `authUser.*` / `getStoredUser()` (today: `id`, `name`, `full_name`, `email`, `organizations`, `role_title`, `career_role`, `career_role_title`, `readiness`, `readiness_score`). Define the minimal stored shape: user `{ id, name, full_name?, email?, …display fields }` and organizations `{ id, name, type, verification_status }`. Do not store roles for gating, because the cookie is client-writable (see Q3). Confirm `email` is needed before keeping it.
2. Make `saveSession` write that shape. Old full cookies are replaced at the next login. Do not migrate them in place.
3. After Q2: stop writing `skillspan_token`. Keep reading it for one release so an old cookie is ignored safely, then remove the Bearer path.
4. `downloadCompanyDocument`: resolve the URL against `API_BASE_URL`. If its origin differs, throw a typed error and send nothing.
5. `rawRequest`: on 419, throw `{ status: 419, originRejected: true, code, message, requestId }`. Do not call `clearSession()`.
6. Add `requestId` (from the `request_id` body field) to every thrown error without changing existing keys.

### Phase B — Login lockout (AC-02)

7. `rawRequest`: on 429, read `Retry-After` (integer seconds) into `retryAfter`.
8. `Login.jsx` and `CompanyLogin.jsx`: a 429 state shows lockout copy and disables submit for `retryAfter` seconds when present. No automatic retry.
9. Google login: no 429 is published. Show the server message as today.

### Phase C — Output encoding and links (AC-05)

10. Company notifications: `safeRedirect(n.link, null)` before use. Unsafe → no link.
11. Confirm `ReviewerDashboard` and `EvidenceStatus` render `record.url` only from the `evidenceApi` normaliser (which applies `safeExternalUrl` https-only). If any path bypasses it, route it through the normaliser.
12. Remove the `SkillMatrix` console log.
13. Tests: a payload string such as `<img src=x onerror=alert(1)>` renders as text in a notification title, a candidate name, an assistant message, and an evidence description. A `javascript:` link is not rendered as an `href`.

### Phase D — Client-only gates (sprint task 1)

14. Hand the §2.2 table to QA for TC-02 with learner, company, and admin accounts. Record each result in §12.
15. `/review`: apply Q3. If the route stays, gate it on a **server-provided** role (not the cookie). The backend 403 remains the real check.
16. Gap 10: after QA verifies evidence-by-id ownership, fix the `api.js` comment so it matches the result.

### Phase E — Repository and hosting (AC-03, AC-04)

17. Add `vitest-*.json` to `.gitignore`. Untrack `vitest-otp.json` in a reviewed commit.
18. Ask whoever wrote `BACKEND_OTP_VERIFY_CONTRACT.md` whether `NewPassword123!` is only an example. If it was ever real, rotate it.
19. Propose `vercel.json` headers to DevOps and do not merge without their OK. Candidates: `Strict-Transport-Security`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `X-Frame-Options: DENY` / `frame-ancestors 'none'`, `Permissions-Policy`. A `Content-Security-Policy` must allow at least the API origin (`connect-src`), Google Identity Services (script / frame / connect), and any font or image hosts the app loads. Build it in report-only mode first and check every screen.
20. DevOps adds secret and dependency scanning in CI (NFR-MNT-06). Not done in this repo.

### Phase F — Tests and hand-off

21. Unit tests (`securityHardening.test.js`): minimal cookie shape, no token cookie after Q2, Authorization only to the API origin, 419 → `originRejected` with session kept, 429 → `retryAfter`, `request_id` → `requestId`.
22. Keep the full suite green. Correction: `npm run lint` reports **49 errors and 14 warnings** across 24 files, not 3 (re-counted 24 Dec 2026). None comes from this story: `Login.jsx` (1) and `SkillMatrix.jsx` (4) show the same errors at `HEAD`. Leave them to US-REL-05 unless it hands them back.
23. Manual: log in as a learner and a company user. Edit the `skillspan_user` cookie to add an organization. Open `/company/dashboard` and confirm the API answers 401 / 403 and the UI recovers. Send one mutation from an untrusted origin in a test environment and confirm the 419 copy. Run a QA lockout test on a test account only.

---

## 8. High-level flow

```mermaid
flowchart LR
  ui[React screens]
  gates[Client gates: RequireAuth, RequireCompanyAuth, permission flags]
  api[src/api.js rawRequest / XHR]
  cookie[HttpOnly skillspan_auth]
  laravel[Laravel /api/v1]
  origin[Trusted Origin + X-Requested-With check]
  policy[Auth, role, organization, ownership policies]

  ui --> gates
  gates -->|UX only| ui
  ui --> api
  api -->|credentials include, X-Requested-With| laravel
  cookie --> laravel
  laravel --> origin
  origin -->|419 if untrusted| api
  origin --> policy
  policy -->|401 / 403 / 404| api
  policy -->|200| api
```

The client gates only decide what the user sees. Every allow / deny decision happens in Laravel.

---

## 9. Routing map (affected)

| Path | Auth | Change |
| --- | --- | --- |
| `/login` | public | 429 lockout and 419 states |
| `/company/login` | public | 429 lockout and 419 states |
| `/review` | `RequireAuth` today | Q3 decision. Backend 403 stays the real check. |
| `/company/notifications` | `RequireCompanyAuth` | Safe links only |
| `/company/profile` (documents) | `RequireCompanyAuth` | Same-origin document download only |

---

## 10. Dependencies, open questions, and out of scope

### Depends on

- Backend answers to Q1–Q7 below.
- QA TC-02 (authorization matrix) and TC-20 (lockout) runs on test accounts.
- DevOps decision on hosting headers and CI secret scanning.

### Open questions for backend / DevOps

| # | Question | Why it matters |
| --- | --- | --- |
| Q1 | Which frontend origins are trusted in production (the Vercel domain and any preview domains)? | If the origin is missing, every mutation answers 419 in production (gap 13). |
| Q2 | Is `AUTH_COOKIE_EXPOSE_TOKEN` off for browser logins in production? | Then the frontend can drop the readable token cookie (gap 2). |
| Q3 | Is evidence review still done in this frontend's `/review`, or only in the Laravel admin panel? | Decides whether `/review` is gated or removed (§2.2). |
| Q4 | Will the docs publish 419 on all cookie-authenticated mutations, the `CSRF_ORIGIN_MISMATCH` code, and the 429 login body? | Keeps the contract honest (gaps 6, 7). |
| Q5 | Is there a learner account-closure / deletion route planned for this release? | AC-08 / BR-09 (gap 12). |
| Q6 | Are `/v1/setup/*` disabled and `/v1/internal/*` unreachable from browsers in production? | `internal/baseline-items` returns correct answers. |
| Q7 | Can the docs publish a `GET` for the signed-in account (for example `GET /auth/me`; today only `PATCH /auth/me` is listed) that returns `name`, `email`, and `phone`? | Company Settings pre-fills the account form from the session cookie and sends `phone` back on save. Until it can read the account from the API, `phone` must stay in `skillspan_user`. Removing it would blank the phone on the next save. |

### Backend / DevOps / QA hand-offs from this review (not frontend work)

- Route-by-route policy review and the authorization matrix (backend + QA).
- Verify evidence-by-id ownership (gap 10) with two learner accounts.
- Rate limits on login, contact, and export (backend). The login limit is documented, but contact and export limits are not.
- TLS, API security headers, CORS answers for untrusted origins (DevOps).
- Secret and dependency scanning in CI (DevOps).

### Out of scope

- Admin screens (Laravel admin panel).
- New npm dependencies.
- Arabic for the auth screens beyond the new lockout / origin strings (US-REL-03).
- Building account deletion without a published route.
- Changing backend logic or API responses.

---

## 11. Definition of done (frontend)

- [ ] `skillspan_user` holds only the fields screens read. No phone, address, postal code, Google ID, roles pivot, or token. *Done except `phone`, which stays until Q7.*
- [ ] No auth token is written to browser-readable storage (after Q2).
- [x] Credentials are sent only to the API origin. Cross-origin document URLs are refused without a request.
- [x] Every state-changing request carries `X-Requested-With`.
- [x] 419 shows origin-rejected copy, keeps the session, and is not retried.
- [x] Login and organization login show a lockout state on 429 and honour `Retry-After` when present. *Unit-tested. The live 429 body still comes from QA TC-20.*
- [x] Notification links pass `safeRedirect`. Payload links pass `safeExternalUrl`. No HTML injection APIs in `src/`.
- [x] No payload `console.log` in `src/`.
- [ ] §2.2 gate table is handed to QA, and each gate has a recorded backend denial (TC-02).
- [ ] `/review` follows the Q3 decision.
- [x] `vitest-otp.json` untracked and test reports ignored. *Removal staged; it lands with the next commit. The sample password question (task 18) is still open.*
- [ ] Hosting security headers proposed to DevOps (merged only with their OK).
- [x] New strings in EN and AR on screens that already support Arabic.
- [x] `securityHardening.test.js` passes and the full suite stays green.
- [x] No new npm dependencies.

---

## 12. OpenAPI confirmation result

Checked against `docs/docs.json` (exported 24 Dec 2026) with targeted lookups, plus the 24 Dec live API check.

1. `cookieAuth` / `bearerAuth` — **confirmed**. Browser sessions use the HttpOnly `skillspan_auth` cookie. A Bearer token is exposed only when `AUTH_COOKIE_EXPOSE_TOKEN` is enabled.
2. CSRF rule — **confirmed in docs and live**: state-changing requests need `X-Requested-With: XMLHttpRequest` and a trusted `Origin`. No CSRF token flow.
3. 419 — **documented only on the three login routes**. Live, it also comes from `POST /talent/lists` with code `CSRF_ORIGIN_MISMATCH`, which the docs do not list.
4. Login lockout — **documented**: 5 failed attempts → 5-minute lockout, 429 with `Retry-After`, 20 requests per minute. 429 body schema **not** published. `login/google` publishes no 429.
5. Error envelope — **confirmed**: `ErrorResponse { success, message, code, request_id, details }` and `ValidationErrorResponse { message, errors }`.
6. `GET /evidence/{id}` ownership — **docs say enforced (404 for others). The code comment says not. Unverified live.**
7. `PUT /evidence/{id}/review` — **confirmed** 403 for non-admins.
8. Privacy routes — **confirmed**: professional-record export (`text/html`) and visibility, talent visibility, contact preferences, organization deactivate (optional `{ reason }`). **No learner account-closure / deletion route.**
9. Upload limits — **published only** for `proof_file` (5 MB, jpg/jpeg/png/pdf) and `evidence_file` (10 MB, pdf/jpg/jpeg/png/webp, private disk). Both match the FE checks. Logo, avatar, company documents, and submissions publish no limits. No 413 anywhere.
10. Public operations — 22 without `security`. `setup/create-admin`, `setup/create-mentor`, and `internal/baseline-items` are secret-header gated and must stay out of browser reach (Q6).
11. The `/api/v1/...` strings in `src/` were matched to docs paths automatically. 98 of 156 path patterns matched. Each matched route lists 401 and/or 403, except the public reference routes and `resend-otp`. The other 58 did not match because the matcher could not normalise template strings (query builders and `${…}` ids). This is **not** evidence that they are undocumented. A full route-by-route matrix is QA's TC-02 task.
12. Not run in this pass: CORS preflight from an untrusted origin, API response security headers, the live 429 body, and evidence-by-id ownership. They are listed for QA / DevOps.

---

## 13. Implementation status (24 Dec 2026)

Everything below needed no backend, DevOps, or QA answer. Nothing here is committed yet.

### Done

| Task | Where | What changed |
| --- | --- | --- |
| 1–2 | `src/api.js` (`sessionUserShape`, `saveSession`) | `skillspan_user` keeps only the fields screens read: `id`, `user_id`, `learner_id`, `uuid`, `name`, `full_name`, `first_name`, `last_name`, `display_name`, `email`, `phone`, `phone_number`, `readiness_score`, `readinessScore`, `career_role_title`, `role_title`, `organization_id`, `career_role { id, slug, title }`. Organizations keep `{ id, name, type, verification_status }`. Roles, pivots, Google ID, timestamps, and the organization's address and contact details are dropped. `saveSession` returns the stored copy. `email` stays because Company Settings shows it. |
| 1–2 | `Login.jsx`, `CompanyLogin.jsx`, `RegisterWizard.jsx` | The app holds the same trimmed copy in memory (`AuthContext`), so a fresh login and a reload see the same user. Side effect: `/company/login` now keeps `organizations` on the in-memory user too. |
| 4 | `downloadCompanyDocument` | Builds the URL as before (absolute, or `API_BASE_URL` + path). If its origin is not the API origin (another host, or `http:` for the API host), it throws `{ status: 404, code: 'DOCUMENT_UNAVAILABLE' }` and sends nothing. 404 makes the documents card show its usual "Not available" state. |
| 5–7 | `apiError()` in `src/api.js` | One error builder for `rawRequest`, the XHR upload, and the document download. Existing keys unchanged. Adds `requestId` when the body has `request_id`, and `retryAfter` on 429 when `Retry-After` is whole seconds (an HTTP date or junk is ignored). On 419: `originRejected: true`, the server's text moves to `serverMessage`, and `message` becomes the page-language copy below. No `clearSession()`, no retry. |
| 8–9 | `src/components/auth/useLoginLockout.js` | Used by `Login.jsx` and `CompanyLogin.jsx`. With `Retry-After`: an alert with the lockout message, plus a submit button that stays disabled and shows "Try again in m:ss" until the time ends. Without it: the message only, submit enabled, and the message clears when the user edits the form. Submitting while locked sends nothing. Nothing says "5 minutes". Google login unchanged (no 429 published). |
| 10 | `normalizeNotification` in `companyDashboardApi.js` | The link goes through `safeRedirect(…, null)`. It is sanitised once in the normaliser, so the dashboard card and the history page both get it. |
| 11 | `evidenceApi.js` + `EvidenceStatus`, `EvidenceDetail`, `ReviewerDashboard` | There was a bypass: when `reference` was not http(s), the raw value went into `url`, and `EvidenceStatus` put `url` in an `href` for every record. The normaliser now adds `link` (https only, else `null`). The three screens put only `link` in an `href` and show anything else as text. |
| 12 | `SkillMatrix.jsx` | Removed the raw `/skills/taxonomy` `console.log` and the copy that pointed to it. The "no learner id" warning now logs the stored user's key names, not the object (it held email and phone). |
| 13 | Tests (below) | Hostile text renders as text in a notification title, body, and project name, a list and candidate name, and an evidence description. A `javascript:` link never reaches an `href`. The assistant message was already covered by `safeContent.test.jsx`. |
| 16 (comment only) | `getEvidenceById` in `src/api.js` | The stale "no ownership check" note now says what the docs say and that QA TC-02 still has to verify it. Fix it again if QA finds otherwise. |
| 17 | `.gitignore` | Added `vitest-*.json`. `git rm --cached vitest-otp.json` is staged. The file stays on disk. |
| Extra | `ProfileView.jsx` | The company website from the profile payload becomes a link only when it is http(s). Otherwise it is shown as text. |

Strings (EN + AR, chosen by the page `lang`, like the rest of the client):

| Key | EN | AR |
| --- | --- | --- |
| 419 (`api.js`) | The server could not verify this page. Refresh the page and try again. | تعذّر على الخادم التحقق من هذه الصفحة. حدّث الصفحة ثم حاول مرة أخرى. |
| Lockout message | Too many sign-in attempts. Please wait before you try again. | محاولات تسجيل دخول كثيرة. انتظر قليلاً قبل أن تحاول مرة أخرى. |
| Lockout button | Try again in {m:ss} | حاول مرة أخرى بعد {m:ss} |

### Where the code differs from this plan

- **`phone` stays in the cookie** (task 1, DoD row 1). Company Settings pre-fills the account form from `user.phone` and sends `phone || null` on save, and the docs publish no GET for the account. See Q7.
- **An unsafe notification link opens the type's own screen** (for example `/company/applicants?project=4`) instead of "no link" (task 10). That is what a notification without a link already did. Both are in-app paths.
- **The 419 copy lives in `api.js`**, not in `sprint4Messages.js` / `src/i18n` (§6). Every screen that shows `err.message` gets it without per-screen changes.
- **The lockout countdown is on the submit button.** The alert above the form does not change every second, so screen readers announce it once.

### Tests

- `src/__tests__/securityHardening.test.js` (12): trimmed cookie and return value, 419 mapping (session kept, no session-expired event, one request, EN and AR copy), 429 `retryAfter` (seconds, HTTP date, missing), `requestId` with existing keys unchanged, document download origin check, XHR upload 419 / 429.
- `src/components/auth/__tests__/loginLockout.test.jsx` (6): countdown and unlock, no retry while locked, no-header case, other errors unchanged, Arabic copy, trimmed user handed to `onLoginSuccess`.
- `CompanyNotifications.test.jsx` (+2), `TalentLists.test.jsx` (+1), `src/components/evidence/__tests__/evidenceLinks.test.jsx` (3).
- Full suite: 82 files, 535 passed, 3 skipped. ESLint on every changed file: no new problems. `vite build`: passes.

### Still open

| Task | Waits on |
| --- | --- |
| 3: stop writing `skillspan_token` | Q2 |
| `phone` out of the cookie | Q7 |
| 15: `/review` | Q3 |
| 14, 16: §2.2 gate table and evidence-by-id ownership | QA TC-02 |
| Live 429 body, lockout on a test account | QA TC-20 |
| 18: `NewPassword123!` in `BACKEND_OTP_VERIFY_CONTRACT.md` | Whoever wrote that file |
| 19–20: hosting headers, CI scanning | DevOps |
| Production origin list (419 in production) | Q1 |
| 23: manual checks (edited cookie, untrusted origin, lockout) | A test environment and test accounts |
| Commit the `vitest-otp.json` removal | The next reviewed commit |
