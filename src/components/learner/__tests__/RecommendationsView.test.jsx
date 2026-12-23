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
  getRecommendationExplanation,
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
  scoreComponents: [{ key: 'skill_match', score: 0, weight: 0.35, contribution: 0, applicable: true }],
  rank: 1,
  eligible: true,
  actionable: true,
  algorithmVersion: 'recommendation-engine-v1',
  generatedAt: '2026-12-22T12:26:05+00:00',
  careerRoleId: 1,
};

function mount(onNavigate = vi.fn()) {
  return render(
    <PreferencesProvider>
      <MemoryRouter>
        <RecommendationsView onNavigate={onNavigate} />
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
    return {
      items: [],
      page: 1,
      lastPage: 1,
      limitingReasons: ['No eligible recommendations are available for this category.'],
      nextActions: ['Review your career roadmap and complete skill evidence.'],
    };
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
    limitingReasons: ['No eligible recommendations are available for this category.'],
    nextActions: [],
  });
  submitRecommendationFeedback.mockResolvedValue({ data: { id: 1, event_type: 'save' } });
  getRecommendationExplanation.mockResolvedValue({
    matchedSkills: [],
    gaps: [{ skill_name: 'JavaScript', learner_level: 0, required_level: 2.5 }],
    goalRelevance: null,
    limitingFactors: ['Missing skill: JavaScript.'],
    scoreComponents: ROLE.scoreComponents,
    unmetRequirements: [],
    expectedGrowth: [],
    algorithmVersion: 'recommendation-engine-v1',
    configVersion: 'recommendation-config-v1',
    calculatedAt: '2026-12-22T12:26:05+00:00',
  });
});

describe('recommendations page', () => {
  it('shows empty project reasons and opens a role without changing the goal', async () => {
    const onNavigate = vi.fn();
    mount(onNavigate);

    expect(await screen.findByText(/No recommendations are available in this category/i)).toBeTruthy();
    expect(screen.getByText(/No eligible recommendations are available/i)).toBeTruthy();

    fireEvent.click(screen.getByRole('tab', { name: /Roles/i }));
    expect(await screen.findByText('Frontend Developer')).toBeTruthy();
    expect(screen.getByText(/Missing skill: JavaScript/i)).toBeTruthy();
    expect(screen.getByText(/Skill match/i)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Why this/i }));
    expect(await screen.findByText(/JavaScript: 0 \/ 2.5/i)).toBeTruthy();
    expect(getRecommendationExplanation).toHaveBeenCalledWith(11);

    fireEvent.click(screen.getByRole('button', { name: /^Open$/i }));
    expect(onNavigate).toHaveBeenCalledWith('roles');
    expect(onNavigate).not.toHaveBeenCalledWith('career-goal');
  });

  it('shows retry after a load error', async () => {
    getTypedRecommendations.mockRejectedValueOnce({ status: 500, message: ' down' });
    mount();
    expect(await screen.findByRole('alert')).toBeTruthy();
    getTypedRecommendations.mockResolvedValueOnce({
      items: [],
      page: 1,
      lastPage: 1,
      limitingReasons: ['No eligible recommendations are available for this category.'],
      nextActions: [],
    });
    fireEvent.click(screen.getByRole('button', { name: /Try again/i }));
    await waitFor(() => expect(getTypedRecommendations).toHaveBeenCalledTimes(2));
  });

  it('shows an unavailable state after a server failure', async () => {
    getTypedRecommendations.mockRejectedValueOnce({ status: 503, message: 'down' });
    mount();
    expect(await screen.findByText(/Recommendations are unavailable right now/i)).toBeTruthy();
    expect(screen.queryByText('Frontend Developer')).toBeNull();
  });

  it('renders Arabic copy from preferences', async () => {
    window.localStorage.setItem('skillspan.preferences.v1', JSON.stringify({ theme: 'light', accent: 'blue', lang: 'ar' }));
    mount();
    expect(await screen.findByRole('heading', { name: 'التوصيات' })).toBeTruthy();
    expect(screen.getByRole('tab', { name: /المسارات/ })).toBeTruthy();
  });

  it('disables open when the item is not actionable', async () => {
    getTypedRecommendations.mockResolvedValue({
      items: [{ ...ROLE, actionable: false }],
      page: 1,
      lastPage: 1,
      limitingReasons: [],
      nextActions: [],
    });
    mount();
    fireEvent.click(await screen.findByRole('tab', { name: /Roles/i }));
    expect(await screen.findByText(/Not actionable/i)).toBeTruthy();
    expect(screen.getByRole('button', { name: /^Open$/i })).toBeDisabled();
  });
});
