import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';

vi.mock('../../../api', () => ({
  logoutUser: vi.fn(),
  logoutAllDevices: vi.fn(),
}));

vi.mock('../talentPrivacyApi', async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    getTalentVisibility: vi.fn(),
    patchTalentVisibility: vi.fn(),
    getContactPreferences: vi.fn(),
    patchContactPreferences: vi.fn(),
  };
});

import { logoutAllDevices, logoutUser } from '../../../api';
import { PreferencesProvider } from '../../../preferences/PreferencesContext';
import SettingsView from '../SettingsView';
import { getContactPreferences, getTalentVisibility } from '../talentPrivacyApi';

function mount(onLogout = vi.fn()) {
  return render(
    <PreferencesProvider>
      <MemoryRouter>
        <SettingsView onLogout={onLogout} />
      </MemoryRouter>
    </PreferencesProvider>,
  );
}

beforeEach(() => {
  window.localStorage.clear();
  document.documentElement.removeAttribute('data-theme');
  document.documentElement.removeAttribute('dir');
  vi.clearAllMocks();
  getTalentVisibility.mockResolvedValue({
    companyVisible: false,
    visibleSectionIds: [],
    availableSections: [],
    consentText: null,
    currentConsentVersion: null,
    consentVersion: null,
    grantedAt: null,
  });
  getContactPreferences.mockResolvedValue({ invitationsAllowed: false, messagesAllowed: false });
});

describe('settings page', () => {
  it('switches the theme from the appearance cards', async () => {
    mount();

    expect(document.documentElement.dataset.theme).toBe('light');
    fireEvent.click(screen.getByRole('button', { name: /Dark/ }));
    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(await screen.findByText('Privacy & Visibility')).toBeTruthy();
    expect(screen.getByText('Contact preferences')).toBeTruthy();
  });

  it('switches language and flips the layout to RTL', async () => {
    mount();

    fireEvent.click(screen.getByRole('button', { name: /العربية/ }));

    expect(document.documentElement.dir).toBe('rtl');
    expect(screen.getByText('الإعدادات')).toBeTruthy();
    expect(await screen.findByText('الخصوصية والظهور')).toBeTruthy();
  });

  it('logs out of every device through the API', async () => {
    const onLogout = vi.fn();
    logoutAllDevices.mockResolvedValue({});
    mount(onLogout);

    fireEvent.click(screen.getByRole('button', { name: /all devices/i }));

    await waitFor(() => expect(logoutAllDevices).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(onLogout).toHaveBeenCalled());
  });

  it('stays signed in when the logout call fails', async () => {
    const onLogout = vi.fn();
    logoutUser.mockRejectedValue({ status: 500, message: 'Server unavailable' });
    mount(onLogout);

    fireEvent.click(screen.getByRole('button', { name: /^Log out$/ }));

    expect(await screen.findByText('Server unavailable')).toBeTruthy();
    expect(onLogout).not.toHaveBeenCalled();
  });
});
