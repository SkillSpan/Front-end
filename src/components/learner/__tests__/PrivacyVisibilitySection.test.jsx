import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';

vi.mock('../talentPrivacyApi', async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    getTalentVisibility: vi.fn(),
    patchTalentVisibility: vi.fn(),
  };
});

import { PreferencesProvider } from '../../../preferences/PreferencesContext';
import PrivacyVisibilitySection from '../PrivacyVisibilitySection';
import { getTalentVisibility, patchTalentVisibility } from '../talentPrivacyApi';

const HIDDEN = {
  companyVisible: false,
  visibleSectionIds: [],
  availableSections: [{ id: 'skill', labels: { en: 'Skill', ar: 'المهارات' } }],
  consentText: { en: 'I agree that verified companies may find my profile.', ar: 'أوافق' },
  currentConsentVersion: 'sprint6-v1',
  consentVersion: null,
  grantedAt: null,
};

function mount() {
  return render(
    <PreferencesProvider>
      <PrivacyVisibilitySection />
    </PreferencesProvider>,
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  window.localStorage.clear();
  getTalentVisibility.mockResolvedValue(HIDDEN);
  patchTalentVisibility.mockResolvedValue({ ...HIDDEN, companyVisible: true });
});

describe('privacy visibility section', () => {
  it('requires consent confirmation before turning visibility on', async () => {
    mount();
    const toggle = await screen.findByRole('switch', { name: /Visible to companies/i });
    fireEvent.click(toggle);
    expect(patchTalentVisibility).not.toHaveBeenCalled();
    expect(screen.getByText(/I agree that verified companies may find my profile/i)).toBeTruthy();

    fireEvent.click(screen.getByRole('checkbox', { name: /Skill/i }));
    getTalentVisibility.mockResolvedValue({ ...HIDDEN, companyVisible: true, visibleSectionIds: ['skill'] });
    fireEvent.click(screen.getByRole('button', { name: /Confirm and turn on/i }));

    await waitFor(() => expect(patchTalentVisibility).toHaveBeenCalledWith({
      company_visible: true,
      consent_given: true,
      visible_sections: ['skill'],
      consent_version: 'sprint6-v1',
    }));
  });

  it('does not enable visibility when no sections are selected', async () => {
    mount();
    const toggle = await screen.findByRole('switch', { name: /Visible to companies/i });
    fireEvent.click(toggle);
    fireEvent.click(screen.getByRole('button', { name: /Confirm and turn on/i }));
    expect(patchTalentVisibility).not.toHaveBeenCalled();
    expect(screen.getByRole('alert')).toHaveTextContent(/Select at least one record section/i);
  });

  it('does not save an empty section list while visibility is on', async () => {
    getTalentVisibility.mockResolvedValue({ ...HIDDEN, companyVisible: true, visibleSectionIds: ['skill'] });
    mount();
    fireEvent.click(await screen.findByRole('checkbox', { name: /Skill/i }));
    fireEvent.click(screen.getByRole('button', { name: /Save sections/i }));
    expect(patchTalentVisibility).not.toHaveBeenCalled();
    expect(screen.getByRole('alert')).toHaveTextContent(/Select at least one record section/i);
  });

  it('saves selected sections as string ids when visibility is on', async () => {
    getTalentVisibility.mockResolvedValue({ ...HIDDEN, companyVisible: true, visibleSectionIds: [] });
    mount();
    fireEvent.click(await screen.findByRole('checkbox', { name: /Skill/i }));
    fireEvent.click(screen.getByRole('button', { name: /Save sections/i }));
    await waitFor(() => expect(patchTalentVisibility).toHaveBeenCalledWith({
      company_visible: true,
      consent_given: true,
      consent_version: 'sprint6-v1',
      visible_sections: ['skill'],
    }));
  });

  it('turns visibility off with company_visible false', async () => {
    getTalentVisibility.mockResolvedValue({ ...HIDDEN, companyVisible: true });
    mount();
    fireEvent.click(await screen.findByRole('switch', { name: /Visible to companies/i }));
    await waitFor(() => expect(patchTalentVisibility).toHaveBeenCalledWith({ company_visible: false }));
  });
});
