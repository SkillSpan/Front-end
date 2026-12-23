/*
 * US-REC-02 / US-REC-03 — typed learner recommendations, explanations, and feedback.
 * OpenAPI: GET /api/v1/recommendations?type=project|resource|assessment|role
 *          GET /api/v1/recommendations/{recommendation}/explanation
 *          GET /api/v1/recommendations/saved
 *          GET /api/v1/recommendations/hidden
 *          POST /api/v1/recommendations/{recommendation}/feedback  event_type save|hide|decline
 *
 * Typed list empty-state keys (`limiting_reasons`, `next_actions`) and the
 * live card / explanation shapes were observed on the staging API. The
 * OpenAPI 200 schema still describes the legacy project list. Map only keys
 * that are present. Do not POST /events until `event_type` is confirmed.
 * TODO(api): recommendation view/open event_type enum and version field.
 * TODO(api): report category enum, report/event version source, restore path,
 * and the rating write path.
 */
import { companyRequest } from '../../api';
import { toQuery } from '../company/projects/api/shared';

export const RECOMMENDATION_TYPES = ['project', 'resource', 'assessment', 'role'];
export const RECOMMENDATION_LISTS = [...RECOMMENDATION_TYPES, 'saved', 'hidden'];
export const FEEDBACK_EVENT_TYPES = ['save', 'hide', 'decline'];

export const RECOMMENDATION_ENDPOINTS = {
  list: (params) => `/api/v1/recommendations${toQuery(params)}`,
  explanation: (id) => `/api/v1/recommendations/${encodeURIComponent(id)}/explanation`,
  saved: (params) => `/api/v1/recommendations/saved${toQuery(params)}`,
  hidden: (params) => `/api/v1/recommendations/hidden${toQuery(params)}`,
  feedback: (id) => `/api/v1/recommendations/${encodeURIComponent(id)}/feedback`,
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
    title: firstText(data.title, project.title) || null,
    reason: firstText(data.reason) || reasonsText(data.reasons) || null,
    limitingFactors: stringList(data.limiting_factors),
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

export async function submitRecommendationFeedback(id, { eventType, reason } = {}) {
  if (!FEEDBACK_EVENT_TYPES.includes(eventType)) {
    throw { status: 422, message: 'Unsupported recommendation feedback event.', errors: { event_type: ['Unsupported recommendation feedback event.'] } };
  }
  const body = { event_type: eventType };
  const text = typeof reason === 'string' ? reason.trim() : '';
  if (text) body.reason = text.slice(0, 2000);
  return companyRequest(RECOMMENDATION_ENDPOINTS.feedback(id), { method: 'POST', body });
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
