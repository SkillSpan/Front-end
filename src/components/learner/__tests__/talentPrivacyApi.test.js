import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../../../api', () => ({
  companyRequest: vi.fn(),
  unwrapApiData: (payload) => payload?.data?.data ?? payload?.data ?? payload,
}));

import { companyRequest } from '../../../api';
import {
  getContactPreferences,
  getMyTalentInvitations,
  getTalentInvitation,
  getTalentVisibility,
  INVITATION_RESPONSES,
  patchContactPreferences,
  patchTalentVisibility,
  respondToTalentInvitation,
  TALENT_PRIVACY_ENDPOINTS,
} from '../talentPrivacyApi';

const VISIBILITY = {
  data: {
    company_visible: false,
    visible_sections: [],
    available_sections: [{ id: 'skill', labels: { en: 'Skill', ar: 'المهارات' } }],
    consent_text: { en: 'Consent EN', ar: 'موافقة' },
    current_consent_version: 'sprint6-v1',
    consent_version: null,
    granted_at: null,
  },
};

beforeEach(() => {
  companyRequest.mockReset();
});

describe('talentPrivacyApi', () => {
  it('reads talent visibility from the confirmed path', async () => {
    companyRequest.mockResolvedValue(VISIBILITY);
    const result = await getTalentVisibility();
    expect(companyRequest).toHaveBeenCalledWith(TALENT_PRIVACY_ENDPOINTS.visibility);
    expect(result.companyVisible).toBe(false);
    expect(result.availableSections[0].id).toBe('skill');
    expect(result.currentConsentVersion).toBe('sprint6-v1');
  });

  it('patches company_visible and consent fields', async () => {
    companyRequest.mockResolvedValue({ data: { company_visible: true } });
    await patchTalentVisibility({
      company_visible: true,
      consent_given: true,
      consent_version: 'sprint6-v1',
      visible_sections: ['skill'],
    });
    expect(companyRequest).toHaveBeenCalledWith(TALENT_PRIVACY_ENDPOINTS.visibility, {
      method: 'PATCH',
      body: {
        company_visible: true,
        consent_given: true,
        consent_version: 'sprint6-v1',
        visible_sections: ['skill'],
      },
    });
  });

  it('patches both contact preference booleans', async () => {
    companyRequest.mockResolvedValue({ data: { invitations_allowed: true, messages_allowed: false } });
    const result = await getContactPreferences();
    expect(result.invitationsAllowed).toBe(true);
    await patchContactPreferences({ invitations_allowed: false, messages_allowed: true });
    expect(companyRequest).toHaveBeenLastCalledWith(TALENT_PRIVACY_ENDPOINTS.contactPreferences, {
      method: 'PATCH',
      body: { invitations_allowed: false, messages_allowed: true },
    });
  });

  it('keeps invitation list meta and posts the response string', async () => {
    companyRequest.mockResolvedValueOnce({
      data: [{ id: 9, status: 'pending', message: 'Join us' }],
      meta: { current_page: 1, last_page: 1, total: 1, per_page: 12 },
    });
    const list = await getMyTalentInvitations({ page: 1 });
    expect(companyRequest).toHaveBeenCalledWith('/api/v1/talent/invitations/me?page=1');
    expect(list.items[0].id).toBe(9);
    expect(list.total).toBe(1);

    companyRequest.mockResolvedValueOnce({
      data: {
        id: 11,
        company_name: 'ALwesam',
        project_title: null,
        message: 'Join us',
        status: 'pending',
        can_respond: true,
        sent_at: '2026-12-22T11:32:35+00:00',
        responded_at: null,
      },
    });
    const detail = await getTalentInvitation(11);
    expect(companyRequest).toHaveBeenLastCalledWith('/api/v1/talent/invitations/11');
    expect(detail.organizationName).toBe('ALwesam');
    expect(detail.canRespond).toBe(true);
    expect(detail.createdAt).toBe('2026-12-22T11:32:35+00:00');

    companyRequest.mockResolvedValueOnce({ data: { id: 9, status: 'accepted' } });
    await respondToTalentInvitation(9, INVITATION_RESPONSES.accept);
    expect(companyRequest).toHaveBeenLastCalledWith('/api/v1/talent/invitations/9/response', {
      method: 'POST',
      body: { response: 'accept' },
    });
  });
});
