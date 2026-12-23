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
    submitRecommendationFeedback: vi.fn(),
  };
});

import { PreferencesProvider } from '../../../preferences/PreferencesContext';
import RecommendationsView from '../RecommendationsView';
import {
  getHiddenRecommendations,
  getSavedRecommendations,
  getTypedRecommendations,
  submitRecommendationFeedback,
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
  submitRecommendationFeedback.mockResolvedValue({ data: { id: 90, event_type: 'save' } });
});

describe('recommendation feedback actions', () => {
  it('saves a role card and keeps rating/report unsent', async () => {
    mount();
    fireEvent.click(await screen.findByRole('tab', { name: /Roles/i }));
    expect(await screen.findByText('Frontend Developer')).toBeTruthy();
    expect(screen.getByRole('button', { name: /Rate 1/i })).toBeDisabled();
    expect(screen.getByRole('button', { name: /^Report$/i })).toBeDisabled();

    fireEvent.click(screen.getByRole('button', { name: /^Save$/i }));
    await waitFor(() => expect(submitRecommendationFeedback).toHaveBeenCalledWith(11, { eventType: 'save', reason: '' }));
  });

  it('hides with an optional reason and keeps the card if the request fails', async () => {
    mount();
    fireEvent.click(await screen.findByRole('tab', { name: /Roles/i }));
    fireEvent.click(await screen.findByRole('button', { name: /^Hide$/i }));
    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'Later' } });
    submitRecommendationFeedback.mockRejectedValueOnce({ status: 422, message: 'Could not hide' });
    fireEvent.click(screen.getByRole('button', { name: /^Confirm$/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Could not hide');
    expect(screen.getByText('Frontend Developer')).toBeTruthy();

    submitRecommendationFeedback.mockResolvedValueOnce({ data: { event_type: 'hide' } });
    fireEvent.click(screen.getByRole('button', { name: /^Confirm$/i }));
    await waitFor(() => expect(submitRecommendationFeedback).toHaveBeenLastCalledWith(11, { eventType: 'hide', reason: 'Later' }));
  });

  it('shows empty saved and hidden lists without a restore action', async () => {
    mount();
    fireEvent.click(await screen.findByRole('tab', { name: /^Saved$/i }));
    expect(await screen.findByText(/No saved recommendations yet/i)).toBeTruthy();

    fireEvent.click(screen.getByRole('tab', { name: /^Hidden$/i }));
    expect(await screen.findByText(/No hidden recommendations yet/i)).toBeTruthy();
    expect(screen.getByText(/Restore is not available yet/i)).toBeTruthy();
    expect(screen.queryByRole('button', { name: /Restore/i })).toBeNull();
  });

  it('shows Arabic saved and hidden tabs with rtl document direction', async () => {
    window.localStorage.setItem('skillspan.preferences.v1', JSON.stringify({ theme: 'light', accent: 'blue', lang: 'ar' }));
    mount();
    fireEvent.click(await screen.findByRole('tab', { name: 'المحفوظة' }));
    expect(await screen.findByText('لا توجد توصيات محفوظة بعد.')).toBeTruthy();
    fireEvent.click(screen.getByRole('tab', { name: 'المخفية' }));
    expect(await screen.findByText('لا توجد توصيات مخفية بعد.')).toBeTruthy();
    expect(screen.getByText('الاستعادة غير متاحة بعد.')).toBeTruthy();
    expect(document.documentElement.dir).toBe('rtl');
  });
});
