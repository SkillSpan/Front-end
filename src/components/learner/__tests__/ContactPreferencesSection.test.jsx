import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';

vi.mock('../talentPrivacyApi', () => ({
  getContactPreferences: vi.fn(),
  patchContactPreferences: vi.fn(),
}));

import { PreferencesProvider } from '../../../preferences/PreferencesContext';
import ContactPreferencesSection from '../ContactPreferencesSection';
import { getContactPreferences, patchContactPreferences } from '../talentPrivacyApi';

function mount() {
  return render(
    <PreferencesProvider>
      <ContactPreferencesSection />
    </PreferencesProvider>,
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  window.localStorage.clear();
  getContactPreferences.mockResolvedValue({ invitationsAllowed: false, messagesAllowed: false });
  patchContactPreferences.mockResolvedValue({ invitationsAllowed: true, messagesAllowed: false });
});

describe('contact preferences section', () => {
  it('saves both booleans as soon as a switch changes', async () => {
    mount();
    getContactPreferences.mockResolvedValue({ invitationsAllowed: true, messagesAllowed: false });
    fireEvent.click(await screen.findByRole('switch', { name: /Allow invitations/i }));

    await waitFor(() => expect(patchContactPreferences).toHaveBeenCalledWith({
      invitations_allowed: true,
      messages_allowed: false,
    }));
    expect(screen.queryByRole('button', { name: /Save preferences/i })).toBeNull();
  });
});
