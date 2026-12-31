/*
 * US-REC-02 / US-REC-03 — typed learner recommendations, explanations, and feedback.
 * OpenAPI: GET /api/v1/recommendations?type=project|resource|assessment|role
 *          GET /api/v1/recommendations/{recommendation}/explanation
 *          GET /api/v1/recommendations/saved
 *          GET /api/v1/recommendations/hidden
 *          POST /api/v1/recommendations/{recommendation}/events    event_type save|hide|restore|rating
 *          POST /api/v1/recommendations/{recommendation}/reports   version, category, idempotency_key, comment?
 *          (POST .../feedback only records the event; it changes no list, so it is not used)
 *
 * Typed list empty-state keys (`limiting_reasons`, `next_actions`) and the
 * live card / explanation shapes were observed on the staging API. The
 * OpenAPI 200 schema still describes the legacy project list. Map only keys
 * that are present. save, hide and restore on `/events` were confirmed live on
 * 26 Dec 2026. `rating` needs the integer `rating` field. The server has no decline/"not relevant" event_type.
 * OpenAPI lists no report categories; these three passed live validation.
 * TODO(api): view/click events, and the learner's own rating on the card.
 */
import { getCurrentLang } from '../../i18n/currentLang';
import { localizedField } from '../../i18n/localizedField';
import { companyRequest } from '../../api';
import { IDEMPOTENCY_HEADER, newIdempotencyKey, toQuery } from '../company/projects/api/shared';

export const RECOMMENDATION_TYPES = ['project', 'resource', 'assessment', 'role'];
export const RECOMMENDATION_LISTS = [...RECOMMENDATION_TYPES, 'saved', 'hidden'];
export const REPORT_CATEGORIES = ['unsafe', 'irrelevant', 'unfair'];
export const EVENT_TYPES = ['save', 'hide', 'restore', 'rating'];

export const RECOMMENDATION_ENDPOINTS = {
  list: (params) => `/api/v1/recommendations${toQuery(params)}`,
  explanation: (id) => `/api/v1/recommendations/${encodeURIComponent(id)}/explanation`,
  saved: (params) => `/api/v1/recommendations/saved${toQuery(params)}`,
  hidden: (params) => `/api/v1/recommendations/hidden${toQuery(params)}`,
  events: (id) => `/api/v1/recommendations/${encodeURIComponent(id)}/events`,
  reports: (id) => `/api/v1/recommendations/${encodeURIComponent(id)}/reports`,
};

const asObject = (value) => (value && typeof value === 'object' && !Array.isArray(value) ? value : {});

function firstText(...values) {
  for (const value of values) {
    if (typeof value === 'string' && value.trim()) return value.trim();
    if (typeof value === 'number' && Number.isFinite(value)) return String(value);
  }
  return '';
}

function finiteNumber(value) {
  if (value == null || value === '') return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

function stringList(value) {
  if (Array.isArray(value)) {
    return value.map((row) => (typeof row === 'string' ? row.trim() : firstText(row?.text, row?.reason, row?.message))).filter(Boolean);
  }
  if (typeof value === 'string' && value.trim()) return [value.trim()];
  return [];
}

function reasonsText(value) {
  if (Array.isArray(value)) return value.filter(Boolean).join(' ');
  return firstText(value);
}

export function normalizeScoreComponents(value) {
  const source = asObject(value);
  return Object.entries(source).map(([key, row]) => {
    const item = asObject(row);
    return {
      key,
      score: finiteNumber(item.score),
      weight: finiteNumber(item.weight),
      contribution: finiteNumber(item.contribution),
      applicable: item.applicable === true ? true : item.applicable === false ? false : null,
      raw: row,
    };
  }).filter((row) => row.score != null || row.weight != null || row.contribution != null || row.applicable != null);
}

export function normalizeRecommendation(row) {
  const data = asObject(row);
  const project = asObject(data.project);
  const eligible = data.eligible === true ? true
    : data.eligible === false ? false
      : data.eligibility_state === 'eligible' ? true
        : data.eligibility_state === 'ineligible' ? false
          : null;
  return {
    id: data.id ?? null,
    itemId: data.item_id ?? null,
    projectId: data.project_id ?? project.id ?? null,
    careerRoleId: data.career_role_id ?? null,
    type: firstText(data.type) || null,
    // `*_ar` twins are shown when the server sends them; screens reload on a
    // language switch, and `raw` keeps the originals.
    title: localizedField(data, 'title', getCurrentLang()) || localizedField(project, 'title', getCurrentLang()) || null,
    reason: localizedField(data, 'reason', getCurrentLang()) || reasonsText(data.reasons) || null,
    limitingFactors: stringList(
      getCurrentLang() === 'ar' && data.limiting_factors_ar?.length ? data.limiting_factors_ar : data.limiting_factors),
    scoreComponents: normalizeScoreComponents(data.score_components),
    rank: finiteNumber(data.rank),
    eligible,
    actionable: data.actionable === false || data.access_revoked === true ? false : data.actionable === true ? true : null,
    status: firstText(data.status) || null,
    algorithmVersion: firstText(data.algorithm_version) || null,
    configVersion: firstText(data.config_version, data.configuration_version) || null,
    generatedAt: firstText(data.generated_at, data.calculated_at) || null,
    expiresAt: firstText(data.expires_at) || null,
    assessmentType: firstText(data.assessment_type) || null,
    resourceType: firstText(data.resource_type) || null,
    level: firstText(data.level) || (finiteNumber(data.level) != null ? String(data.level) : null),
    estimatedEffort: firstText(data.estimated_effort) || (finiteNumber(data.estimated_effort) != null ? String(data.estimated_effort) : null),
    actionUrl: firstText(data.action_url) || null,
    targetSkill: firstText(data.target_skill) || null,
    score: finiteNumber(data.score),
    accessRevoked: data.access_revoked === true,
    saved: data.saved === true ? true : data.saved === false ? false : null,
    // The learner's own rating, null until they rate it.
    rating: finiteNumber(data.rating),
    ratingOptions: Array.isArray(data.rating_options)
      ? data.rating_options.map((value) => finiteNumber(value)).filter((value) => value != null)
      : [],
    raw: data,
  };
}

export function normalizeExplanation(payload) {
  const data = asObject(payload?.data && typeof payload.data === 'object' && !Array.isArray(payload.data) ? payload.data : payload);
  return {
    matchedSkills: Array.isArray(data.matched_skills) ? data.matched_skills : (firstText(data.matched_skills) ? [firstText(data.matched_skills)] : []),
    gaps: Array.isArray(data.gaps) ? data.gaps : (firstText(data.gaps) ? [firstText(data.gaps)] : []),
    goalRelevance: data.goal_relevance == null ? null : (typeof data.goal_relevance === 'string' ? data.goal_relevance : data.goal_relevance),
    limitingFactors: stringList(data.limiting_factors),
    scoreComponents: normalizeScoreComponents(data.score_components),
    unmetRequirements: Array.isArray(data.unmet_requirements) ? data.unmet_requirements : (firstText(data.unmet_requirements) ? [firstText(data.unmet_requirements)] : []),
    expectedGrowth: Array.isArray(data.expected_growth) ? data.expected_growth : (data.expected_growth && typeof data.expected_growth === 'object' ? data.expected_growth : (firstText(data.expected_growth) ? [firstText(data.expected_growth)] : [])),
    algorithmVersion: firstText(data.algorithm_version) || null,
    configVersion: firstText(data.config_version, data.configuration_version) || null,
    calculatedAt: firstText(data.calculated_at, data.generated_at) || null,
    configuration: data.configuration ?? null,
    raw: data,
  };
}

export function normalizeRecommendationPage(payload, fallback = {}) {
  const body = asObject(payload);
  const rows = Array.isArray(body.data) ? body.data : Array.isArray(payload) ? payload : [];
  const meta = asObject(body.meta);
  return {
    items: rows.map(normalizeRecommendation),
    page: finiteNumber(meta.current_page) || Number(fallback.page) || 1,
    lastPage: finiteNumber(meta.last_page) || 1,
    total: finiteNumber(meta.total) ?? rows.length,
    perPage: finiteNumber(meta.per_page) || Number(fallback.perPage) || 15,
    limitingReasons: stringList(body.limiting_reasons),
    nextActions: stringList(body.next_actions),
    raw: body,
  };
}

export async function getTypedRecommendations({ type, page, perPage } = {}) {
  const payload = await companyRequest(RECOMMENDATION_ENDPOINTS.list({
    type,
    page,
    per_page: perPage,
  }));
  return normalizeRecommendationPage(payload, { page, perPage });
}

export async function getRecommendationExplanation(id) {
  return normalizeExplanation(await companyRequest(RECOMMENDATION_ENDPOINTS.explanation(id)));
}

export async function getSavedRecommendations({ page, perPage } = {}) {
  const payload = await companyRequest(RECOMMENDATION_ENDPOINTS.saved({
    page,
    per_page: perPage,
  }));
  return normalizeRecommendationPage(payload, { page, perPage });
}

export async function getHiddenRecommendations({ page, perPage } = {}) {
  const payload = await companyRequest(RECOMMENDATION_ENDPOINTS.hidden({
    page,
    per_page: perPage,
  }));
  return normalizeRecommendationPage(payload, { page, perPage });
}

/** One attempt at an event. Reuse the same object on retry so the server sees one event. */
export function newEventAttempt(eventType) {
  return { key: newIdempotencyKey(eventType), timestamp: new Date().toISOString() };
}

/*
 * The server answers 422 "Idempotency key mismatch." unless the header carries
 * the same key as the body. `version` is the card's `algorithm_version`.
 */
export async function sendRecommendationEvent(item, eventType, { reason, rating, attempt = newEventAttempt(eventType) } = {}) {
  if (!EVENT_TYPES.includes(eventType)) {
    throw { status: 422, message: 'Unsupported recommendation event.', errors: { event_type: ['Unsupported recommendation event.'] } };
  }
  const body = {
    event_type: eventType,
    version: item.algorithmVersion,
    idempotency_key: attempt.key,
    timestamp: attempt.timestamp,
  };
  const text = typeof reason === 'string' ? reason.trim() : '';
  if (text) body.reason = text.slice(0, 2000);
  if (eventType === 'rating') body.rating = rating;
  return companyRequest(RECOMMENDATION_ENDPOINTS.events(item.id), {
    method: 'POST',
    headers: { [IDEMPOTENCY_HEADER]: attempt.key },
    body,
  });
}

export const newReportKey = () => newIdempotencyKey('report');

/*
 * → { id, status } of the report the server created. The body follows OpenAPI.
 * The header is not documented, but the server answers 422 without it.
 */
export async function submitRecommendationReport(item, { category, comment, key = newReportKey() } = {}) {
  const body = { version: item.algorithmVersion, category, idempotency_key: key };
  const text = typeof comment === 'string' ? comment.trim() : '';
  if (text) body.comment = text;
  const payload = await companyRequest(RECOMMENDATION_ENDPOINTS.reports(item.id), {
    method: 'POST',
    headers: { [IDEMPOTENCY_HEADER]: key },
    body,
  });
  const data = asObject(payload?.data);
  return { id: data.id ?? null, status: firstText(data.status) || null };
}

export async function getRecommendationList({ type, page, perPage } = {}) {
  if (type === 'saved') return getSavedRecommendations({ page, perPage });
  if (type === 'hidden') return getHiddenRecommendations({ page, perPage });
  return getTypedRecommendations({ type, page, perPage });
}

export function isExpired(iso, now = Date.now()) {
  if (!iso) return false;
  const time = new Date(iso).getTime();
  return Number.isFinite(time) && time < now;
}

export function isActionable(item, now = Date.now()) {
  if (!item) return false;
  if (item.accessRevoked || item.actionable === false) return false;
  if (isExpired(item.expiresAt, now)) return false;
  return true;
}
