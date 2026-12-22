/*
 * US-COMP-08 — student talent visibility, contact preferences, invitations.
 * OpenAPI: GET/PATCH /api/v1/profile/me/talent-visibility
 *          GET/PATCH /api/v1/profile/me/contact-preferences
 *          GET /api/v1/talent/invitations/me
 *          GET /api/v1/talent/invitations/{invitation}
 *          POST /api/v1/talent/invitations/{invitation}/response
 *
 * GET success bodies are open objects. Normalizers map fields the live
 * payload actually returns and leave missing keys unset.
 */
import { companyRequest, unwrapApiData } from '../../api';
import { normalizePage, toQuery } from '../company/projects/api/shared';

export const TALENT_PRIVACY_ENDPOINTS = {
  visibility: '/api/v1/profile/me/talent-visibility',
  contactPreferences: '/api/v1/profile/me/contact-preferences',
  invitations: (params) => `/api/v1/talent/invitations/me${toQuery(params)}`,
  invitation: (id) => `/api/v1/talent/invitations/${encodeURIComponent(id)}`,
  respond: (id) => `/api/v1/talent/invitations/${encodeURIComponent(id)}/response`,
};

export const INVITATION_RESPONSES = { accept: 'accept', decline: 'decline' };

const asObject = (value) => (value && typeof value === 'object' && !Array.isArray(value) ? value : {});

function firstText(...values) {
  for (const value of values) {
    if (typeof value === 'string' && value.trim()) return value.trim();
    if (typeof value === 'number' && Number.isFinite(value)) return String(value);
  }
  return '';
}

export function localizedText(value, lang = 'en') {
  if (typeof value === 'string' && value.trim()) return value.trim();
  const row = asObject(value);
  return firstText(row[lang], row.en, row.ar);
}

export function sectionId(row) {
  if (typeof row === 'string' || typeof row === 'number') return String(row);
  const obj = asObject(row);
  const id = obj.id ?? obj.key ?? obj.section;
  return id == null || id === '' ? null : String(id);
}

export function normalizeSection(row) {
  const id = sectionId(row);
  if (!id) return null;
  const obj = asObject(row);
  const labels = asObject(obj.labels);
  return {
    id,
    labels: {
      en: firstText(labels.en, obj.label, obj.name, id),
      ar: firstText(labels.ar, obj.label_ar, labels.en, obj.label, obj.name, id),
    },
  };
}

export function normalizeTalentVisibility(payload) {
  const data = asObject(unwrapApiData(payload));
  const available = Array.isArray(data.available_sections)
    ? data.available_sections.map(normalizeSection).filter(Boolean)
    : [];
  const visibleSectionIds = Array.isArray(data.visible_sections)
    ? data.visible_sections.map(sectionId).filter(Boolean)
    : [];
  return {
    companyVisible: data.company_visible === true,
    visibleSectionIds,
    availableSections: available,
    consentText: data.consent_text ?? null,
    currentConsentVersion: firstText(data.current_consent_version, data.consent_version) || null,
    consentVersion: firstText(data.consent_version) || null,
    grantedAt: firstText(data.granted_at) || null,
    raw: data,
  };
}

export function normalizeContactPreferences(payload) {
  const data = asObject(unwrapApiData(payload));
  return {
    invitationsAllowed: data.invitations_allowed === true,
    messagesAllowed: data.messages_allowed === true,
    raw: data,
  };
}

export function normalizeTalentInvitation(row) {
  const envelope = row && typeof row === "object" && row.data && typeof row.data === "object" && !Array.isArray(row.data) && row.id == null;
  const data = asObject(envelope ? row.data : row);
  const org = asObject(data.organization || data.company || data.from);
  const project = asObject(data.project);
  const role = asObject(data.role);
  return {
    id: data.id ?? data.invitation_id ?? null,
    status: firstText(data.status, data.response, data.state) || null,
    type: firstText(data.type) || null,
    message: firstText(data.message, data.body, data.note) || null,
    createdAt: firstText(data.created_at, data.sent_at, data.invited_at) || null,
    respondedAt: firstText(data.responded_at) || null,
    canRespond: data.can_respond === true ? true : data.can_respond === false ? false : null,
    organizationName: firstText(org.name, data.organization_name, data.company_name) || null,
    projectTitle: firstText(project.title, data.project_title, data.project_name) || null,
    roleName: firstText(role.name, data.role_name) || null,
    raw: data,
  };
}

export function visibleSectionsPayload(ids) {
  return (ids || []).map((id) => String(id)).filter(Boolean);
}

export async function getTalentVisibility() {
  return normalizeTalentVisibility(await companyRequest(TALENT_PRIVACY_ENDPOINTS.visibility));
}

export async function patchTalentVisibility(body) {
  const res = await companyRequest(TALENT_PRIVACY_ENDPOINTS.visibility, { method: 'PATCH', body });
  return normalizeTalentVisibility(res);
}

export async function getContactPreferences() {
  return normalizeContactPreferences(await companyRequest(TALENT_PRIVACY_ENDPOINTS.contactPreferences));
}

export async function patchContactPreferences(body) {
  const res = await companyRequest(TALENT_PRIVACY_ENDPOINTS.contactPreferences, { method: 'PATCH', body });
  return normalizeContactPreferences(res);
}

export async function getMyTalentInvitations(params = {}) {
  const payload = await companyRequest(TALENT_PRIVACY_ENDPOINTS.invitations(params));
  return normalizePage(payload, normalizeTalentInvitation, {
    page: Number(params.page) || 1,
    perPage: Number(params.per_page) || 12,
  });
}

export async function getTalentInvitation(id) {
  return normalizeTalentInvitation(await companyRequest(TALENT_PRIVACY_ENDPOINTS.invitation(id)));
}

export async function respondToTalentInvitation(id, response) {
  const res = await companyRequest(TALENT_PRIVACY_ENDPOINTS.respond(id), {
    method: 'POST',
    body: { response },
  });
  return normalizeTalentInvitation(res);
}
