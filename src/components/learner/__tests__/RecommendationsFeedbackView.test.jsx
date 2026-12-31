import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';

vi.mock('../recommendationsApi', async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    getTypedRecommendations: vi.fn(),
    getRecommendationExplanation: vi.fn(),
    getSavedRecommendations: vi.fn(),
    getHiddenRecommendations: vi.fn(),
    sendRecommendationEvent: vi.fn(),
    submitRecommendationReport: vi.fn(),
  };
});

import { PreferencesProvider } from '../../../preferences/PreferencesContext';
import RecommendationsView from '../RecommendationsView';
import {
  getHiddenRecommendations,
  getSavedRecommendations,
  getTypedRecommendations,
  sendRecommendationEvent,
  submitRecommendationReport,
} from '../recommendationsApi';

const ROLE = {
  id: 11,
  type: 'role',
  title: 'Frontend Developer',
  reason: 'Aligned with your target career role: Frontend Developer.',
  limitingFactors: ['Missing skill: JavaScript.'],
  scoreComponents: [],
  rank: 1,
  eligible: true,
  actionable: true,
  saved: false,
  status: 'generated',
  ratingOptions: [1, 2, 3, 4, 5],
  careerRoleId: 1,
  algorithmVersion: 'recommendation-engine-v1',
};

function mount() {
  return render(
    <PreferencesProvider>
      <MemoryRouter>
        <RecommendationsView onNavigate={vi.fn()} />
      </MemoryRouter>
    </PreferencesProvider>,
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  window.localStorage.clear();
  getTypedRecommendations.mockImplementation(async ({ type }) => {
    if (type === 'role') {
      return { items: [ROLE], page: 1, lastPage: 1, limitingReasons: [], nextActions: [] };
    }
    return { items: [], page: 1, lastPage: 1, limitingReasons: [], nextActions: [] };
  });
  getSavedRecommendations.mockResolvedValue({
    items: [],
    page: 1,
    lastPage: 1,
    limitingReasons: ['No eligible recommendations are available for this category.'],
    nextActions: [],
  });
  getHiddenRecommendations.mockResolvedValue({
    items: [],
    page: 1,
    lastPage: 1,
    limitingReasons: [],
    nextActions: [],
  });
  sendRecommendationEvent.mockResolvedValue({ data: { id: 1, status: 'saved' } });
});

describe('recommendation feedback actions', () => {
  it('saves a role card', async () => {
    mount();
    fireEvent.click(await screen.findByRole('tab', { name: /Roles/i }));
    expect(await screen.findByText('Frontend Developer')).toBeTruthy();
    expect(screen.queryByRole('button', { name: /^Not relevant$/i })).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: /^Save$/i }));
    await waitFor(() => expect(sendRecommendationEvent).toHaveBeenCalledWith(ROLE, 'save', expect.objectContaining({ attempt: { key: expect.any(String), timestamp: expect.any(String) } })));

    // Success is confirmed, but the card is not marked saved until the server says so.
    expect(await screen.findByText('Your feedback was recorded.')).toBeTruthy();
    expect(screen.getByRole('button', { name: /^Save$/i })).toBeTruthy();
  });

  it('retries a failed save as the same event', async () => {
    mount();
    fireEvent.click(await screen.findByRole('tab', { name: /Roles/i }));
    sendRecommendationEvent.mockRejectedValueOnce({ status: 0, message: 'Network error' });
    fireEvent.click(await screen.findByRole('button', { name: /^Save$/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Network error');

    fireEvent.click(screen.getByRole('button', { name: /^Save$/i }));
    await waitFor(() => expect(sendRecommendationEvent).toHaveBeenCalledTimes(2));
    expect(sendRecommendationEvent.mock.calls[1]).toEqual(sendRecommendationEvent.mock.calls[0]);
  });

  it('keeps the cards on screen while the list refreshes after feedback', async () => {
    mount();
    fireEvent.click(await screen.findByRole('tab', { name: /Roles/i }));
    await screen.findByText('Frontend Developer');
    let finish;
    getTypedRecommendations.mockImplementationOnce(() => new Promise((resolve) => { finish = resolve; }));
    fireEvent.click(screen.getByRole('button', { name: /^Save$/i }));
    await waitFor(() => expect(finish).toBeTypeOf('function'));
    expect(screen.getByText('Frontend Developer')).toBeTruthy();

    finish({ items: [{ ...ROLE, saved: true }], page: 1, lastPage: 1, limitingReasons: [], nextActions: [] });
    expect(await screen.findByRole('button', { name: /^Saved$/i })).toBeDisabled();
  });

  it('hides with an optional reason and keeps the card if the request fails', async () => {
    mount();
    fireEvent.click(await screen.findByRole('tab', { name: /Roles/i }));
    fireEvent.click(await screen.findByRole('button', { name: /^Hide$/i }));
    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'Later' } });
    sendRecommendationEvent.mockRejectedValueOnce({ status: 422, message: 'Could not hide' });
    fireEvent.click(screen.getByRole('button', { name: /^Confirm$/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Could not hide');
    expect(screen.getByText('Frontend Developer')).toBeTruthy();

    getTypedRecommendations.mockResolvedValueOnce({ items: [], page: 1, lastPage: 1, limitingReasons: [], nextActions: [] });
    fireEvent.click(screen.getByRole('button', { name: /^Confirm$/i }));
    expect(await screen.findByText(/You can restore it from the Hidden tab/i)).toBeTruthy();
    expect(sendRecommendationEvent).toHaveBeenLastCalledWith(ROLE, 'hide', expect.objectContaining({ reason: 'Later' }));
    await waitFor(() => expect(screen.queryByText('Frontend Developer')).toBeNull());
  });

  it('rates a card and marks the chosen value', async () => {
    mount();
    fireEvent.click(await screen.findByRole('tab', { name: /Roles/i }));
    fireEvent.click(await screen.findByRole('button', { name: 'Rate 4' }));
    expect(await screen.findByText('Your rating was recorded.')).toBeTruthy();
    expect(sendRecommendationEvent).toHaveBeenCalledWith(ROLE, 'rating', expect.objectContaining({ rating: 4 }));
    expect(screen.getByRole('button', { name: 'Rate 4' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: 'Rate 5' })).toHaveAttribute('aria-pressed', 'false');
  });

  it('marks the rating the list returns', async () => {
    getTypedRecommendations.mockResolvedValue({
      items: [{ ...ROLE, rating: 3 }], page: 1, lastPage: 1, limitingReasons: [], nextActions: [],
    });
    mount();
    fireEvent.click(await screen.findByRole('tab', { name: /Roles/i }));
    expect(await screen.findByRole('button', { name: 'Rate 3' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: 'Rate 4' })).toHaveAttribute('aria-pressed', 'false');
  });

  it('does not mark a rating the server refused', async () => {
    sendRecommendationEvent.mockRejectedValueOnce({ status: 422, message: 'Could not rate' });
    mount();
    fireEvent.click(await screen.findByRole('tab', { name: /Roles/i }));
    fireEvent.click(await screen.findByRole('button', { name: 'Rate 2' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Could not rate');
    expect(screen.getByRole('button', { name: 'Rate 2' })).toHaveAttribute('aria-pressed', 'false');
  });

  it('reports a card, and a failed report is retried with the same key', async () => {
    submitRecommendationReport.mockRejectedValueOnce({ status: 0, message: 'Network error' }).mockResolvedValueOnce({ id: 5, status: 'open' });
    mount();
    fireEvent.click(await screen.findByRole('tab', { name: /Roles/i }));
    fireEvent.click(await screen.findByRole('button', { name: /^Report$/i }));
    const send = screen.getByRole('button', { name: /^Send report$/i });
    expect(send).toBeDisabled();
    fireEvent.click(screen.getByRole('radio', { name: 'Unfair' }));
    fireEvent.change(screen.getByRole('textbox', { name: /Comment/i }), { target: { value: 'Why?' } });
    fireEvent.click(send);
    expect(await screen.findByRole('alert')).toHaveTextContent('Network error');

    fireEvent.click(screen.getByRole('button', { name: /^Send report$/i }));
    expect(await screen.findByText(/Your report was received\. Reference: 5\./)).toBeTruthy();
    expect(submitRecommendationReport).toHaveBeenCalledWith(ROLE, { category: 'unfair', comment: 'Why?', key: expect.any(String) });
    expect(submitRecommendationReport.mock.calls[1]).toEqual(submitRecommendationReport.mock.calls[0]);
    fireEvent.click(screen.getByRole('button', { name: /^Close$/i }));
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('restores a card from the hidden list', async () => {
    getHiddenRecommendations.mockResolvedValueOnce({ items: [{ ...ROLE, status: 'hidden' }], page: 1, lastPage: 1, limitingReasons: [], nextActions: [] });
    mount();
    fireEvent.click(await screen.findByRole('tab', { name: /^Hidden$/i }));
    const restore = await screen.findByRole('button', { name: /^Restore$/i });
    expect(screen.queryByRole('button', { name: /^Hide$/i })).toBeNull();
    fireEvent.click(restore);
    expect(await screen.findByText('Restored to your recommendations.')).toBeTruthy();
    expect(sendRecommendationEvent).toHaveBeenCalledWith(expect.objectContaining({ id: 11 }), 'restore', expect.anything());
    expect(await screen.findByText(/No hidden recommendations yet/i)).toBeTruthy();
  });

  it('shows empty saved and hidden lists without a restore action', async () => {
    mount();
    fireEvent.click(await screen.findByRole('tab', { name: /^Saved$/i }));
    expect(await screen.findByText(/No saved recommendations yet/i)).toBeTruthy();

    fireEvent.click(screen.getByRole('tab', { name: /^Hidden$/i }));
    expect(await screen.findByText(/No hidden recommendations yet/i)).toBeTruthy();
    expect(screen.queryByRole('button', { name: /Restore/i })).toBeNull();
  });

  it('shows Arabic saved and hidden tabs with rtl document direction', async () => {
    window.localStorage.setItem('skillspan.preferences.v1', JSON.stringify({ theme: 'light', accent: 'blue', lang: 'ar' }));
    mount();
    fireEvent.click(await screen.findByRole('tab', { name: 'المحفوظة' }));
    expect(await screen.findByText('لا توجد توصيات محفوظة بعد.')).toBeTruthy();
    fireEvent.click(screen.getByRole('tab', { name: 'المخفية' }));
    expect(await screen.findByText('لا توجد توصيات مخفية بعد.')).toBeTruthy();
    expect(document.documentElement.dir).toBe('rtl');
  });
});
