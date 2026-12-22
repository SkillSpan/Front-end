import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';

vi.mock('../talentPrivacyApi', async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    getMyTalentInvitations: vi.fn(),
  };
});

import { PreferencesProvider } from '../../../preferences/PreferencesContext';
import TalentInvitationsView from '../TalentInvitationsView';
import { getMyTalentInvitations } from '../talentPrivacyApi';

function mount() {
  return render(
    <PreferencesProvider>
      <MemoryRouter initialEntries={['/talent-invitations']}>
        <Routes>
          <Route path="/talent-invitations" element={<TalentInvitationsView />} />
          <Route path="/talent-invitations/:id" element={<p>Invitation detail</p>} />
        </Routes>
      </MemoryRouter>
    </PreferencesProvider>,
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  window.localStorage.clear();
});

describe('talent invitations list', () => {
  it('shows the live invitation row and opens its details', async () => {
    getMyTalentInvitations.mockResolvedValue({
      items: [{
        id: 11,
        organizationName: 'ALwesam',
        message: 'Join the project.',
        status: 'pending',
        createdAt: '2026-12-22T11:32:35+00:00',
      }],
      page: 1,
      lastPage: 1,
      total: 1,
    });
    mount();

    expect(await screen.findByText('ALwesam')).toBeTruthy();
    expect(screen.getByText('Join the project.')).toBeTruthy();
    expect(screen.getByText('Pending')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /ALwesam/i }));
    expect(await screen.findByText('Invitation detail')).toBeTruthy();
  });

  it('shows the empty state', async () => {
    getMyTalentInvitations.mockResolvedValue({ items: [], page: 1, lastPage: 1, total: 0 });
    mount();
    expect(await screen.findByText(/No invitations yet/i)).toBeTruthy();
  });
});
