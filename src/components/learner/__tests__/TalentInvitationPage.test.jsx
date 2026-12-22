import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';

vi.mock('../talentPrivacyApi', async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    getTalentInvitation: vi.fn(),
    respondToTalentInvitation: vi.fn(),
  };
});

import { PreferencesProvider } from '../../../preferences/PreferencesContext';
import TalentInvitationPage from '../TalentInvitationPage';
import { getTalentInvitation, respondToTalentInvitation } from '../talentPrivacyApi';

function mount(id = '9') {
  return render(
    <PreferencesProvider>
      <MemoryRouter initialEntries={[`/talent-invitations/${id}`]}>
        <Routes>
          <Route path="/talent-invitations/:id" element={<TalentInvitationPage />} />
        </Routes>
      </MemoryRouter>
    </PreferencesProvider>,
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  window.localStorage.clear();
});

describe('talent invitation page', () => {
  it('posts accept when the student accepts', async () => {
    getTalentInvitation
      .mockResolvedValueOnce({
        id: 9,
        status: 'pending',
        canRespond: true,
        organizationName: 'Nova Tech',
        message: 'We would like to invite you.',
        createdAt: '2026-12-22T11:32:35+00:00',
      })
      .mockResolvedValueOnce({
        id: 9,
        status: 'accepted',
        canRespond: false,
        organizationName: 'Nova Tech',
      });
    respondToTalentInvitation.mockResolvedValue({ id: 9, status: 'accepted' });
    mount();

    expect(await screen.findByRole('heading', { name: /Invitation details/i })).toBeTruthy();
    expect(screen.getByText('Nova Tech')).toBeTruthy();
    expect(screen.getByText('Pending')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /^Accept$/ }));
    await waitFor(() => expect(respondToTalentInvitation).toHaveBeenCalledWith('9', 'accept'));
    expect(await screen.findByText(/You accepted this invitation/i)).toBeTruthy();
  });

  it('posts decline after the confirm dialog', async () => {
    getTalentInvitation
      .mockResolvedValueOnce({ id: 9, status: 'pending', canRespond: true, organizationName: 'Nova Tech' })
      .mockResolvedValueOnce({ id: 9, status: 'declined', canRespond: false, organizationName: 'Nova Tech' });
    respondToTalentInvitation.mockResolvedValue({ id: 9, status: 'declined' });
    mount();

    fireEvent.click(await screen.findByRole('button', { name: /^Decline$/ }));
    fireEvent.click(screen.getAllByRole('button', { name: /^Decline$/ }).at(-1));
    await waitFor(() => expect(respondToTalentInvitation).toHaveBeenCalledWith('9', 'decline'));
  });

  it('shows not found on 404', async () => {
    getTalentInvitation.mockRejectedValueOnce({ status: 404, message: 'Missing' });
    mount();
    expect(await screen.findByText(/Invitation not found/i)).toBeTruthy();
  });

  it('keeps pending controls after a 422', async () => {
    getTalentInvitation.mockResolvedValue({ id: 9, status: 'pending', organizationName: 'Nova Tech' });
    respondToTalentInvitation.mockRejectedValue({ status: 422, message: 'Invalid response' });
    mount();
    fireEvent.click(await screen.findByRole('button', { name: /^Accept$/ }));
    expect(await screen.findByText('Invalid response')).toBeTruthy();
    expect(screen.getByRole('button', { name: /^Accept$/ })).toBeTruthy();
  });
});
