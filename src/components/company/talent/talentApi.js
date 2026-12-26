/*
 * Talent — US-COMP-05 (search + ranking), US-COMP-06 (evidence summary +
 * comparison), US-COMP-07 (saved lists, internal notes, contact).
 * Requirements: COMP-01..07, PROF-04, PORT-02/03/05, BR-PORT-06, ADL-08/16/17,
 * NFR-XFA-01/03, NFR-SEC-06/07, NFR-PERF-03, NOT-01, UC-12, TC-13, TC-24.
 *
 * REAL routes (OpenAPI, 23 Dec 2026):
 *   GET /api/v1/talent            ?search&career_role(slug)&min_readiness(0–100)&sort(readiness|recent)&project_id&page&per_page(1–100)
 *                                 → data[] with career_role { id, slug, title }, readiness { score, band },
 *                                   top_skills[] TalentSkill { name, level, max_level, verified }, rank, rationale, availability
 *                                 an unsupported sort → 422 (never ignored silently)
 *                                 with project_id, ranking is job-specific and sort is ignored
 *   GET /api/v1/talent/filters    → { career_roles[{ id, title, slug }], readiness_bands[] }
 *   GET /api/v1/talent/{student}  → profile; a candidate you may not see → 404 (not 403)
 *                                 skills[] TalentSkill, projects[] { title, role, state, sponsor_org, joined_at, left_at },
 *                                 evaluation { authorized, evaluations_count, overall_rating, criteria_scores, reviewed_at }, contactable
 *   POST /api/v1/talent/compare   → { student_ids }; live data used `students`, `skills` matrix, `unavailable`
 *   GET /api/v1/talent/search     → not published; live 404. Do not call.
 *   GET /api/v1/talent/candidates/{id}/summary → sprint draft name. Not in OpenAPI. Do not call.
 *   GET/POST /api/v1/talent/lists                 POST { name }
 *   GET/PATCH/DELETE /api/v1/talent/lists/{list}  PATCH { name }
 *   POST /api/v1/talent/lists/{list}/candidates   { student_id }
 *   DELETE /api/v1/talent/lists/{list}/candidates/{student}
 *   GET/POST /api/v1/talent/candidates/{student}/notes  POST { body }
 *   POST /api/v1/talent/candidates/{student}/contact    { type, message, project_id? }
 *                                 OpenAPI request lists type + project_id; 201 returns message. Keep sending message.
 *   POST /api/v1/talent/contact-all                     { message } → { sent_to }
 *   GET /api/v1/talent/funnel  and  GET /api/v1/company/analytics/funnel
 *                                 both published; inner keys open. Lists + dashboard keep /talent/funnel
 *                                 until a live company body chooses otherwise.
 * TODO(api): Idempotency-Key header; contact type enum; contact block codes; funnel inner keys.
 *
 * Everything a candidate did not consent to share is filtered by the backend
 * before ranking (BR-05); this module only renders what comes back.
 */
import { apiKey } from '../../../cache/queryCache';
import { idempotencyHeaders, liveCall, normalizePage, previewCall, toQuery, unwrapApiData } from '../projects/api/shared';
import { SAMPLE_LISTS, SAMPLE_NOTES, SAMPLE_RANKING, SAMPLE_TALENT, SAMPLE_TALENT_FILTERS } from './talentMock';

export const TALENT_ENDPOINTS = {
  // Guide §7 — confirmed.
  list: (params) => `/api/v1/talent${toQuery(params)}`,
  filters: () => '/api/v1/talent/filters',
  candidate: (id) => `/api/v1/talent/${encodeURIComponent(id)}`,
  compare: () => '/api/v1/talent/compare', // POST { student_ids: [] }
  // US-COMP-07 — confirmed in OpenAPI 23 Dec 2026.
  createList: () => '/api/v1/talent/lists', // POST { name }
  addToList: (listId) => `/api/v1/talent/lists/${encodeURIComponent(listId)}/candidates`, // POST { student_id }
  addNote: (id) => `/api/v1/talent/candidates/${encodeURIComponent(id)}/notes`, // POST { body }
  contact: (id) => `/api/v1/talent/candidates/${encodeURIComponent(id)}/contact`, // POST { type, message, project_id? }
  contactAll: () => '/api/v1/talent/contact-all', // POST { message } → { sent_to }
  lists: () => '/api/v1/talent/lists', // GET
  listDetail: (listId) => `/api/v1/talent/lists/${encodeURIComponent(listId)}`, // GET · PATCH { name } · DELETE
  removeFromList: (listId, id) => `/api/v1/talent/lists/${encodeURIComponent(listId)}/candidates/${encodeURIComponent(id)}`, // DELETE
  notes: (id) => `/api/v1/talent/candidates/${encodeURIComponent(id)}/notes`, // GET
  funnel: () => '/api/v1/talent/funnel', // GET open object; sprint also names /company/analytics/funnel
  analyticsFunnel: () => '/api/v1/company/analytics/funnel',
};

export const TALENT_PAGE_SIZE = 8;
export const TALENT_SORTS = ['recent', 'readiness']; // guide: anything else → 422
export const READINESS_BANDS = ['foundation_needed', 'developing', 'moderate_readiness', 'near_ready', 'highly_ready'];
export const BAND_TONE = { foundation_needed: 'gray', developing: 'amber', moderate_readiness: 'blue', near_ready: 'violet', highly_ready: 'green' };
export const COMPARE_MAX = 4;
// ASSUMED COMP-01 filters — sent only when /talent/filters lists their values (so the backend supports them).
export const EXTRA_FILTERS = ['skills', 'locations', 'languages', 'availability'];
const EXTRA_PARAM = { skills: 'skills', locations: 'location', languages: 'language', availability: 'availability' };

export const TALENT_RANK_PROJECT_STATES = ['approved', 'open', 'selection', 'active'];

export function talentParams({ search = '', role = '', minReadiness = '', sort = 'readiness', page = 1, perPage = TALENT_PAGE_SIZE, extra = {}, projectId = '', allowExtra = false } = {}) {
  const project = Number(projectId);
  const hasProject = Number.isFinite(project) && project >= 1;
  const params = {
    search: search || undefined,
    career_role: role || undefined,
    min_readiness: minReadiness === '' || minReadiness == null ? undefined : Number(minReadiness),
    sort: hasProject ? undefined : sort,
    project_id: hasProject ? project : undefined,
    page,
    per_page: perPage,
  };
  // Unpublished COMP-01 query keys stay off live calls. Preview may still send them.
  if (allowExtra) {
    Object.entries(extra || {}).forEach(([k, val]) => { if (val !== '' && val != null && EXTRA_PARAM[k]) params[EXTRA_PARAM[k]] = val; });
  }
  return params;
}

const v = (preview) => (preview ? { variant: 'preview' } : undefined);
export const talentKeys = {
  list: (q, preview) => apiKey('/api/v1/talent', talentParams({ ...q, allowExtra: Boolean(preview) }), v(preview)),
  filters: (preview) => apiKey('/api/v1/talent/filters', null, v(preview)),
  candidate: (id, preview) => apiKey(`/api/v1/talent/${id}`, null, v(preview)),
  notes: (id, preview) => apiKey(`/api/v1/talent/candidates/${id}/notes`, null, v(preview)),
  lists: (preview) => apiKey('/api/v1/talent/lists', null, v(preview)),
  savedList: (listId, preview) => apiKey(`/api/v1/talent/lists/${listId}`, null, v(preview)),
  funnel: (preview) => apiKey('/api/v1/talent/funnel', null, v(preview)),
};

/* ------------------------------------------------------------------ */
/* Normalizers                                                         */
/* ------------------------------------------------------------------ */

const skillOf = (s) => (typeof s === 'string'
  ? { id: s, name: s, level: null, maxLevel: null, verified: null }
  : {
    id: s.skill_id ?? s.id ?? s.name,
    name: s.name ?? s.skill_name ?? '',
    level: s.level ?? null,
    maxLevel: s.max_level ?? null,
    verified: s.verified === true ? true : s.verified === false ? false : (s.verification_state ? s.verification_state === 'verified' : null),
  });

export function careerRoleTitle(role) {
  if (typeof role === 'string' && role.trim()) return role.trim();
  if (role && typeof role === 'object') {
    const title = role.title ?? role.name ?? '';
    return typeof title === 'string' ? title.trim() : '';
  }
  return '';
}

function finiteOrNull(value) {
  if (value == null || value === '') return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

/** A search row: OpenAPI list keys first. Unpublished keys stay null unless the payload includes them. */
export function normalizeCandidateRow(c = {}) {
  return {
    // `student_id` wins when present: a row inside a shortlist carries BOTH the
    // list-item id (`id`) and the student it points at (`student_id`). Using
    // `id` there linked to `/company/talent/4` — the list item — instead of the
    // student, so "view" on a saved candidate answered 404.
    id: c.student_id ?? c.id,
    name: c.name || '',
    careerRole: careerRoleTitle(c.career_role),
    readiness: c.readiness ? { score: c.readiness.score ?? null, band: c.readiness.band ?? null } : null,
    topSkills: (c.top_skills || []).map(skillOf),
    location: c.location || null,
    languages: c.languages || [],
    availability: c.availability || null,
    rank: finiteOrNull(c.rank),
    matchScore: finiteOrNull(c.match_score),
    projectsCount: c.projects_count ?? (Array.isArray(c.projects) ? c.projects.length : null),
    evaluationsCount: c.evaluations_count ?? (Array.isArray(c.evaluations) ? c.evaluations.length : (c.evaluation && typeof c.evaluation === 'object' ? finiteOrNull(c.evaluation.evaluations_count) : null)),
    updatedAt: c.data_freshness ?? c.updated_at ?? null,
    rationale: normalizeRationale(c.rationale),
  };
}

export function normalizeRationale(r) {
  if (!r || typeof r !== 'object' || Array.isArray(r)) return null;
  const factors = Array.isArray(r.factors)
    ? r.factors.map((f) => ({ key: f?.key, weight: f?.weight ?? null, contribution: f?.contribution ?? null, evidence: f?.evidence || '' })).filter((f) => f.key)
    : [];
  const limitations = Array.isArray(r.limitations) ? r.limitations.filter(Boolean) : [];
  const version = r.config_version ?? r.version ?? null;
  if (!factors.length && !limitations.length && !version) return null;
  return { version, factors, limitations };
}

function verificationOf(item = {}) {
  if (item.verified === true) return true;
  if (item.verified === false) return false;
  if (item.verification_state) return item.verification_state === 'verified';
  return null;
}

function projectOf(p = {}) {
  return {
    id: p.id ?? null,
    title: p.title || '',
    type: p.type ?? p.project_type ?? null,
    teamRole: p.team_role ?? p.role ?? null,
    sponsorOrg: p.sponsor_org ?? null,
    state: p.state ?? p.status ?? null,
    joinedAt: p.joined_at ?? null,
    leftAt: p.left_at ?? null,
    contribution: p.contribution ?? null,
    verified: verificationOf(p),
    completedAt: p.completed_at ?? null,
  };
}

function evaluationRowOf(e = {}) {
  return { project: e.project ?? null, summary: e.summary ?? null, band: e.score_band ?? null };
}

export function normalizeEvaluation(ev) {
  if (!ev || typeof ev !== 'object' || Array.isArray(ev)) return null;
  return {
    authorized: ev.authorized === true,
    count: finiteOrNull(ev.evaluations_count),
    overallRating: finiteOrNull(ev.overall_rating),
    reviewedAt: ev.reviewed_at ?? null,
    criteria: Array.isArray(ev.criteria_scores)
      ? ev.criteria_scores.filter((row) => row && row.key).map((row) => ({ key: row.key, score: finiteOrNull(row.score) }))
      : [],
  };
}

function contactAllowedOf(c = {}) {
  if (typeof c.contactable === 'boolean') return c.contactable;
  return c.contact_allowed !== false;
}

function limitationsOf(c = {}) {
  if (Array.isArray(c.limitations)) return c.limitations.filter(Boolean);
  if (Array.isArray(c.rationale?.limitations)) return c.rationale.limitations.filter(Boolean);
  return null;
}

export function normalizeCandidate(c = {}) {
  return {
    ...normalizeCandidateRow(c),
    bio: c.bio || null,
    specialization: c.specialization || null,
    universityName: c.university_name || null,
    academicLevel: c.academic_level || null,
    careerStatus: c.career_status || null,
    enrollmentStatus: c.enrollment_status || null,
    graduationStatus: typeof c.graduation_status === 'boolean' ? c.graduation_status : null,
    expectedGraduation: c.expected_graduation || null,
    preferredWorkType: c.preferred_work_type || null,
    interests: Array.isArray(c.interests) ? c.interests.filter(Boolean) : [],
    completenessPercent: finiteOrNull(c.completeness_percent),
    visibility: c.visibility || null,
    skills: (c.skills || c.verified_skills || c.top_skills || []).map(skillOf),
    projects: Array.isArray(c.projects) ? c.projects.map(projectOf) : null,
    evaluations: Array.isArray(c.evaluations) ? c.evaluations.map(evaluationRowOf) : null,
    evaluation: normalizeEvaluation(c.evaluation),
    limitations: limitationsOf(c) || [],
    contactAllowed: contactAllowedOf(c),
  };
}

/* ------------------------------------------------------------------ */
/* Preview backend                                                      */
/* ------------------------------------------------------------------ */

let db;
const NOW = () => new Date().toISOString();
const clone = (x) => JSON.parse(JSON.stringify(x));
function fail(status, code, message, extra = {}) { throw { status, code, message, ...extra }; }

export function resetTalentMock() {
  db = {
    talent: clone(SAMPLE_TALENT),
    hidden: new Set([90]), // consent withdrawn after being saved (BR-09 / TC-24)
    lists: clone(SAMPLE_LISTS),
    notes: clone(SAMPLE_NOTES),
    contacts: [{ candidate_id: 31, type: 'invite', at: '2026-10-29T09:00:00Z', responded: true }],
    seq: 100,
  };
  db.lists[0].candidate_ids.push(90);
}
resetTalentMock();
/** Preview / tests: hide a candidate as if they withdrew consent. */
export function mockHideCandidate(id) { db.hidden.add(Number(id)); }

function visible(id) { return db.talent.find((c) => c.id === Number(id) && !db.hidden.has(c.id)); }
const days = (iso) => Math.max(0, Math.round((Date.parse('2026-11-04T00:00:00Z') - Date.parse(iso)) / 86400000));

function rationaleOf(c) {
  const verified = c.top_skills.filter((s) => s.verification_state === 'verified');
  const vProjects = (c.projects || []).filter((p) => p.verification_state === 'verified');
  const limitations = [];
  if (!(c.projects || []).length) limitations.push('no_projects');
  if (!(c.evaluations || []).length) limitations.push('no_evaluations');
  if (c.top_skills.some((s) => s.verification_state !== 'verified')) limitations.push('self_declared_skills');
  if (days(c.updated_at) > 90) limitations.push('stale');
  return {
    config_version: SAMPLE_RANKING.version,
    factors: [
      { key: 'verified_skills', weight: 0.4, contribution: Math.min(40, verified.reduce((a, s) => a + s.level * 3, 0)), evidence: verified.map((s) => `${s.name} ${s.level}/5`).join(', ') },
      { key: 'project_evidence', weight: 0.3, contribution: Math.min(30, vProjects.length * 15), evidence: vProjects.map((p) => p.title).join(', ') },
      { key: 'evaluations', weight: 0.2, contribution: Math.min(20, (c.evaluations || []).length * 12), evidence: (c.evaluations || []).map((e) => e.project).join(', ') },
      { key: 'freshness', weight: 0.1, contribution: days(c.updated_at) <= 30 ? 10 : days(c.updated_at) <= 90 ? 6 : 2, evidence: c.updated_at },
    ],
    limitations,
  };
}

function rowOf(c) {
  return { id: c.id, name: c.name, career_role: c.career_role, readiness: c.readiness, top_skills: c.top_skills, location: c.location, languages: c.languages, availability: c.availability, projects_count: (c.projects || []).length, evaluations_count: (c.evaluations || []).length, data_freshness: c.updated_at, rationale: rationaleOf(c) };
}

function mockSearch(params) {
  if (params.sort && !TALENT_SORTS.includes(params.sort)) fail(422, 'VALIDATION_ERROR', 'The selected sort is invalid.', { errors: { sort: ['The selected sort is invalid.'] } });
  let rows = db.talent.filter((c) => !db.hidden.has(c.id)); // BR-02/BR-05: consent first
  const q = String(params.search || '').toLowerCase();
  if (q) rows = rows.filter((c) => c.name.toLowerCase().includes(q));
  if (params.career_role) rows = rows.filter((c) => c.role_slug === params.career_role);
  if (params.min_readiness != null) rows = rows.filter((c) => c.readiness.score >= Number(params.min_readiness));
  if (params.skills) rows = rows.filter((c) => c.top_skills.some((s) => String(s.skill_id) === String(params.skills) && s.verification_state === 'verified'));
  if (params.location) rows = rows.filter((c) => c.location === params.location);
  if (params.language) rows = rows.filter((c) => c.languages.includes(params.language));
  if (params.availability) rows = rows.filter((c) => c.availability === params.availability);
  // Deterministic order (ADL-17): ties broken by id.
  rows.sort(params.sort === 'readiness'
    ? (a, b) => b.readiness.score - a.readiness.score || a.id - b.id
    : (a, b) => String(b.updated_at).localeCompare(String(a.updated_at)) || a.id - b.id);
  const per = Math.min(100, Math.max(1, Number(params.per_page) || 15));
  const total = rows.length;
  const last = Math.max(1, Math.ceil(total / per));
  const page = Math.min(Math.max(1, Number(params.page) || 1), last);
  return { success: true, data: rows.slice((page - 1) * per, page * per).map(rowOf), meta: { current_page: page, last_page: last, per_page: per, total, ranking_version: SAMPLE_RANKING.version } };
}

function mockCandidate(id) {
  const c = visible(id);
  if (!c) fail(404, 'NOT_FOUND', 'Not found.'); // guide: 404, never 403
  return { success: true, data: { ...rowOf(c), skills: c.top_skills, projects: c.projects, evaluations: c.evaluations, limitations: rationaleOf(c).limitations, contact_allowed: c.contact_allowed !== false } };
}

function mockCompare(ids = []) {
  const shown = ids.map(Number).filter((id) => visible(id));
  return {
    success: true,
    data: {
      evidence_period: { from: '2025-11-04', to: '2026-11-04' },
      candidates: shown.map((id) => mockCandidate(id).data),
      removed_count: ids.length - shown.length, // TC-24: count only, nothing about who
    },
  };
}

function listOut(l) {
  const ids = l.candidate_ids.filter((id) => visible(id));
  return { id: l.id, name: l.name, created_by: l.created_by, created_at: l.created_at, updated_at: l.updated_at, candidates_count: ids.length, hidden_count: l.candidate_ids.length - ids.length, candidates: ids.map((id) => rowOf(visible(id))) };
}
const findList = (id) => db.lists.find((l) => l.id === id) || fail(404, 'NOT_FOUND', 'Not found.');

function mockContact(id, body) {
  const c = visible(id);
  if (!c) fail(404, 'NOT_FOUND', 'Not found.');
  if (c.contact_allowed === false) fail(403, 'CONTACT_NOT_CONSENTED', 'This candidate does not accept company contact.');
  const recent = db.contacts.filter((x) => x.candidate_id === c.id && days(x.at) <= 7).length;
  if (recent >= 2) fail(429, 'CONTACT_RATE_LIMITED', 'You have contacted this candidate twice this week. Try again later.', { details: { retry_after_days: 7 } });
  db.contacts.push({ candidate_id: c.id, type: body.type, at: NOW() });
  return { success: true, data: { id: `ct${++db.seq}`, type: body.type, status: 'sent', sent_at: NOW() } };
}

/* ------------------------------------------------------------------ */
/* API                                                                  */
/* ------------------------------------------------------------------ */

export async function searchTalent(query = {}, { preview } = {}) {
  const params = talentParams({ ...query, allowExtra: Boolean(preview) });
  const res = preview ? await previewCall(() => mockSearch(params)) : await liveCall(TALENT_ENDPOINTS.list(params));
  const page = normalizePage(res, normalizeCandidateRow, { page: query.page, perPage: query.perPage || TALENT_PAGE_SIZE });
  // TODO(api, ASSUMED): meta.suggestions (permitted filter adjustments, BR-12) and meta.ranking_version.
  return { ...page, suggestions: page.meta?.suggestions || null, rankingVersion: page.meta?.ranking_version || null };
}

export async function getTalentFilterOptions({ preview } = {}) {
  const res = preview ? await previewCall(() => ({ success: true, data: SAMPLE_TALENT_FILTERS })) : await liveCall(TALENT_ENDPOINTS.filters());
  const d = unwrapApiData(res) || {};
  return {
    careerRoles: d.career_roles || [],
    readinessBands: d.readiness_bands?.length ? d.readiness_bands : READINESS_BANDS,
    // ASSUMED keys; a filter shows only when the backend lists its values.
    skills: d.skills || null, locations: d.locations || null, languages: d.languages || null, availability: d.availability || null,
  };
}

export async function getCandidate(id, { preview } = {}) {
  const res = preview ? await previewCall(() => mockCandidate(id)) : await liveCall(TALENT_ENDPOINTS.candidate(id));
  return normalizeCandidate(unwrapApiData(res));
}

/*
 * POST /api/v1/talent/compare returns `{ students, skills, unavailable }`.
 *
 * The page used to read `data.candidates`, which the live endpoint never sends,
 * so `people` was always `[]` and the compare screen showed "choose at least
 * two candidates" even with two chosen and a 200 back from the server.
 *
 * `skills` on each student is the top 5 only; the full union lives in the
 * top-level `skills` matrix (`levels[studentId]`), so that is the authoritative
 * per-skill list when it is present.
 */
export function normalizeComparedStudent(s = {}, matrix = null) {
  const ownSkills = (s.skills || []).map(skillOf);
  const fromMatrix = Array.isArray(matrix)
    ? matrix
        .filter((row) => row && row.levels && row.levels[s.id] != null)
        .map((row) => {
          const match = ownSkills.find((sk) => sk.name === row.name);
          return {
            id: row.name,
            name: row.name,
            level: row.levels[s.id],
            maxLevel: match?.maxLevel ?? null,
            verified: row.verified ? Boolean(row.verified[s.id]) : (match ? match.verified : null),
          };
        })
    : null;

  const skills = fromMatrix && fromMatrix.length ? fromMatrix : ownSkills;

  return {
    ...normalizeCandidateRow(s),
    specialization: s.specialization || null,
    universityName: s.university_name || null,
    completenessPercent: finiteOrNull(s.completeness_percent),
    skills,
    // null = the compare payload omitted the key. Do not treat that as "none".
    projects: Array.isArray(s.projects) ? s.projects.map(projectOf) : null,
    evaluations: Array.isArray(s.evaluations) ? s.evaluations.map(evaluationRowOf) : null,
    evaluation: normalizeEvaluation(s.evaluation),
    limitations: limitationsOf(s),
    contactAllowed: contactAllowedOf(s),
  };
}

export async function compareCandidates(ids, { preview } = {}) {
  // `student_ids`: the API names the people after the resource it stores.
  const studentIds = ids.map((id) => {
    const n = Number(id);
    return Number.isInteger(n) ? n : id;
  });
  const body = { student_ids: studentIds };
  const res = preview ? await previewCall(() => mockCompare(ids)) : await liveCall(TALENT_ENDPOINTS.compare(), { method: 'POST', body });
  const d = unwrapApiData(res) || {};

  if (Array.isArray(d.students)) {
    return {
      period: d.evidence_period || null,
      candidates: d.students.map((s) => normalizeComparedStudent(s, d.skills)),
      removedCount: Number(d.removed_count ?? (Array.isArray(d.unavailable) ? d.unavailable.length : 0)),
    };
  }

  return {
    period: d.evidence_period || null,
    candidates: (d.candidates || []).map((c) => {
      const row = normalizeCandidate(c);
      return { ...row, limitations: limitationsOf(c) };
    }),
    removedCount: Number(d.removed_count || 0),
  };
}

function collectionRows(payload) {
  const unwrapped = unwrapApiData(payload);
  if (Array.isArray(unwrapped)) return unwrapped;
  if (Array.isArray(unwrapped?.data)) return unwrapped.data;
  if (Array.isArray(payload?.data)) return payload.data;
  return [];
}

function collectionMeta(payload) {
  const unwrapped = unwrapApiData(payload);
  if (unwrapped && !Array.isArray(unwrapped)) {
    if (unwrapped.meta) return unwrapped.meta;
    if (unwrapped.last_page != null) return unwrapped;
  }
  return payload?.meta || {};
}

async function liveCollection(path) {
  const first = await liveCall(path);
  const rows = collectionRows(first);
  const last = Number(collectionMeta(first).last_page) || 1;
  if (last <= 1) return rows;
  const all = [...rows];
  const join = path.includes('?') ? '&' : '?';
  for (let page = 2; page <= Math.min(last, 20); page += 1) {
    const next = await liveCall(`${path}${join}page=${page}`);
    all.push(...collectionRows(next));
  }
  return all;
}

const createdByOf = (value) => {
  if (typeof value === 'string' && value.trim()) return value.trim();
  if (value && typeof value === 'object' && typeof value.name === 'string' && value.name.trim()) return value.name.trim();
  return null;
};

const normList = (l = {}) => ({
  id: l.id,
  name: l.name,
  // Live lists send `creator: { id, name }` (24 Dec 2026); `created_by` is the preview mock's key.
  createdBy: createdByOf(l.creator ?? l.created_by),
  createdAt: l.created_at,
  updatedAt: l.updated_at,
  count: finiteOrNull(l.candidates_count) ?? (Array.isArray(l.candidates) ? l.candidates.length : null),
  hiddenCount: finiteOrNull(l.hidden_count),
  candidates: (l.candidates || []).map(normalizeCandidateRow),
});

export async function getLists({ preview } = {}) {
  if (preview) {
    const res = await previewCall(() => ({ data: db.lists.map(listOut) }));
    return collectionRows(res).map(normList);
  }
  return (await liveCollection(TALENT_ENDPOINTS.lists())).map(normList);
}
export async function getList(listId, { preview } = {}) {
  const res = preview ? await previewCall(() => ({ data: listOut(findList(listId)) })) : await liveCall(TALENT_ENDPOINTS.listDetail(listId));
  return normList(unwrapApiData(res));
}
export async function createList(name, candidateIds = [], { preview, idempotencyKey } = {}) {
  const path = TALENT_ENDPOINTS.createList();
  if (preview) {
    const res = await previewCall(() => {
      if (!name.trim()) fail(422, 'VALIDATION_ERROR', 'The name field is required.', { errors: { name: ['The name field is required.'] } });
      const l = { id: `L${++db.seq}`, name: name.trim(), candidate_ids: [...new Set(candidateIds.map(Number))], created_by: { name: 'Lina Haddad' }, created_at: NOW(), updated_at: NOW() };
      db.lists.unshift(l); return { data: listOut(l) };
    }, { method: 'POST', path });
    return normList(unwrapApiData(res));
  }
  // The create endpoint takes the list's own fields only; candidates are added
  // one call each afterwards, because that is the endpoint that exists.
  const res = await liveCall(path, { method: 'POST', body: { name }, headers: idempotencyHeaders(idempotencyKey) });
  const created = normList(unwrapApiData(res));
  if (candidateIds.length) {
    await addToList(created.id, candidateIds, { preview });
    return getList(created.id, { preview });
  }
  return created;
}
export async function addToList(listId, candidateIds, { preview } = {}) {
  const path = TALENT_ENDPOINTS.addToList(listId);
  if (preview) {
    const res = await previewCall(() => { const l = findList(listId); l.candidate_ids = [...new Set([...l.candidate_ids, ...candidateIds.map(Number)])]; l.updated_at = NOW(); return { data: listOut(l) }; }, { method: 'POST', path });
    return normList(unwrapApiData(res));
  }
  // One candidate per call — `POST { student_id }`. Adding somebody who is
  // already on the list is a 200, so the loop is safe to retry.
  for (const id of candidateIds) {
    await liveCall(path, { method: 'POST', body: { student_id: Number(id) } });
  }
  return getList(listId, { preview });
}
export async function renameList(listId, name, { preview } = {}) {
  const path = TALENT_ENDPOINTS.listDetail(listId);
  const res = preview
    ? await previewCall(() => { if (!name.trim()) fail(422, 'VALIDATION_ERROR', 'The name field is required.'); const l = findList(listId); l.name = name.trim(); l.updated_at = NOW(); return { data: listOut(l) }; }, { method: 'PATCH', path })
    : await liveCall(path, { method: 'PATCH', body: { name } });
  return normList(unwrapApiData(res));
}
export async function deleteList(listId, { preview } = {}) {
  const path = TALENT_ENDPOINTS.listDetail(listId);
  if (preview) await previewCall(() => { findList(listId); db.lists = db.lists.filter((l) => l.id !== listId); return {}; }, { method: 'DELETE', path });
  else await liveCall(path, { method: 'DELETE' });
  return true;
}
export async function removeFromList(listId, candidateId, { preview } = {}) {
  const path = TALENT_ENDPOINTS.removeFromList(listId, candidateId);
  const res = preview
    ? await previewCall(() => { const l = findList(listId); l.candidate_ids = l.candidate_ids.filter((x) => x !== Number(candidateId)); return { data: listOut(l) }; }, { method: 'DELETE', path })
    : await liveCall(path, { method: 'DELETE' });
  const d = unwrapApiData(res);
  return d?.id ? normList(d) : getList(listId, { preview });
}

const normNote = (n = {}) => ({ id: n.id, body: n.body ?? n.note ?? '', author: n.author?.name ?? n.author ?? '', at: n.created_at ?? null });
export async function getNotes(id, { preview } = {}) {
  if (preview) {
    const res = await previewCall(() => { if (!visible(id)) fail(404, 'NOT_FOUND', 'Not found.'); return { data: db.notes[id] || [] }; });
    return collectionRows(res).map(normNote);
  }
  return (await liveCollection(TALENT_ENDPOINTS.notes(id))).map(normNote);
}
export async function addNote(id, body, { preview, idempotencyKey } = {}) {
  const path = TALENT_ENDPOINTS.addNote(id);
  const res = preview
    ? await previewCall(() => { const n = { id: `n${++db.seq}`, body, author: { name: 'Lina Haddad' }, created_at: NOW() }; db.notes[id] = [n, ...(db.notes[id] || [])]; return { data: n }; }, { method: 'POST', path })
    : await liveCall(path, { method: 'POST', body: { body }, headers: idempotencyHeaders(idempotencyKey) });
  return normNote(unwrapApiData(res));
}

/** Invite or message (Scenario 3). Blocked contact comes back as an error with a shareable reason (Scenario 4). */
export async function contactCandidate(id, { type, message, projectId }, { preview, idempotencyKey } = {}) {
  const body = { type, message, ...(projectId ? { project_id: projectId } : {}) };
  const path = TALENT_ENDPOINTS.contact(id);
  const res = preview
    ? await previewCall(() => mockContact(id, body), { method: 'POST', path })
    : await liveCall(path, { method: 'POST', body, headers: idempotencyHeaders(idempotencyKey) });
  return unwrapApiData(res);
}
// TODO(api): exact codes.
export const CONTACT_BLOCK_CODES = ['CONTACT_NOT_CONSENTED', 'CONTACT_RATE_LIMITED', 'CONTACT_FLAGGED', 'ORGANIZATION_NOT_VERIFIED'];

/**
 * Send one message to EVERY candidate this company may see.
 *
 * The backend expands it to one row per visible student — exactly the set
 * `GET /talent` would return — and answers with how many were reached.
 * `sentTo: 0` is a real outcome (a company that can see nobody), not an error,
 * so the caller must report the number rather than assume success.
 */
export async function contactAllCandidates(message, { preview, idempotencyKey } = {}) {
  const res = preview
    ? await previewCall(() => ({ success: true, data: { sent_to: db.talent.filter((c) => !db.hidden.has(c.id)).length } }), { method: 'POST', path: TALENT_ENDPOINTS.contactAll() })
    : await liveCall(TALENT_ENDPOINTS.contactAll(), { method: 'POST', body: { message }, headers: idempotencyHeaders(idempotencyKey) });

  const d = unwrapApiData(res) || {};
  const sentTo = finiteOrNull(d.sent_to);
  return { sentTo: sentTo == null ? 0 : sentTo };
}

function funnelCount(payload, key) {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) return null;
  if (!Object.prototype.hasOwnProperty.call(payload, key)) return null;
  return finiteOrNull(payload[key]);
}

/** Candidate funnel (COMP-07 AC-09) — aggregate counts only. Missing keys stay null. */
export async function getTalentFunnel({ preview } = {}) {
  const res = preview
    ? await previewCall(() => ({ data: { saved: new Set(db.lists.flatMap((l) => l.candidate_ids.filter((x) => visible(x)))).size, contacted: new Set(db.contacts.map((c) => c.candidate_id)).size, responded: db.contacts.filter((c) => c.responded).length } }))
    : await liveCall(TALENT_ENDPOINTS.funnel());
  const d = unwrapApiData(res) || {};
  return {
    saved: funnelCount(d, 'saved'),
    contacted: funnelCount(d, 'contacted'),
    responded: funnelCount(d, 'responded'),
  };
}
