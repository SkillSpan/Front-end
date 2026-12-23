import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../../../api', () => ({
  companyRequest: vi.fn(),
}));

import { companyRequest } from '../../../api';
import {
  getHiddenRecommendations,
  getRecommendationExplanation,
  getSavedRecommendations,
  getTypedRecommendations,
  normalizeRecommendation,
  normalizeRecommendationPage,
  RECOMMENDATION_ENDPOINTS,
  submitRecommendationFeedback,
} from '../recommendationsApi';

beforeEach(() => {
  companyRequest.mockReset();
});

describe('recommendationsApi', () => {
  it('requests the typed list and keeps empty-state fields', async () => {
    companyRequest.mockResolvedValue({
      data: [],
      meta: { current_page: 1, last_page: 1, total: 0, per_page: 15 },
      limiting_reasons: ['No eligible recommendations are available for this category.'],
      next_actions: ['Review your career roadmap and complete skill evidence.'],
    });

    const result = await getTypedRecommendations({ type: 'project', page: 1, perPage: 15 });

    expect(companyRequest).toHaveBeenCalledWith('/api/v1/recommendations?type=project&page=1&per_page=15');
    expect(result.items).toEqual([]);
    expect(result.limitingReasons[0]).toMatch(/No eligible recommendations/);
    expect(result.nextActions[0]).toMatch(/career roadmap/);
  });

  it('maps a live role card without inventing a score', async () => {
    companyRequest.mockResolvedValue({
      data: [{
        id: 11,
        item_id: 1,
        career_role_id: 1,
        type: 'role',
        title: 'Frontend Developer',
        reason: 'Aligned with your target career role: Frontend Developer.',
        limiting_factors: ['Missing skill: JavaScript.'],
        score_components: { skill_match: { score: 0, weight: 0.35, contribution: 0, applicable: true } },
        rank: 1,
        eligible: true,
        actionable: true,
        algorithm_version: 'recommendation-engine-v1',
        generated_at: '2026-12-22T12:26:05+00:00',
        saved: false,
        rating_options: [1, 2, 3, 4, 5],
        status: 'generated',
      }],
      meta: { current_page: 1, last_page: 1, total: 1, per_page: 15 },
    });

    const result = await getTypedRecommendations({ type: 'role', page: 1, perPage: 15 });
    expect(RECOMMENDATION_ENDPOINTS.list({ type: 'role' })).toBe('/api/v1/recommendations?type=role');
    expect(result.items[0].title).toBe('Frontend Developer');
    expect(result.items[0].score).toBeNull();
    expect(result.items[0].limitingFactors).toEqual(['Missing skill: JavaScript.']);
    expect(result.items[0].scoreComponents[0].key).toBe('skill_match');
    expect(result.items[0].saved).toBe(false);
    expect(result.items[0].ratingOptions).toEqual([1, 2, 3, 4, 5]);
    expect(result.items[0].status).toBe('generated');
  });

  it('loads the explanation path', async () => {
    companyRequest.mockResolvedValue({
      data: {
        matched_skills: [],
        gaps: [{ skill_name: 'HTML', learner_level: 0, required_level: 3 }],
        limiting_factors: ['Missing critical skill: HTML.'],
        algorithm_version: 'recommendation-engine-v1',
        config_version: 'recommendation-config-v1',
        calculated_at: '2026-12-22T12:26:05+00:00',
      },
    });

    const explanation = await getRecommendationExplanation(11);
    expect(companyRequest).toHaveBeenCalledWith('/api/v1/recommendations/11/explanation');
    expect(explanation.gaps[0].skill_name).toBe('HTML');
    expect(explanation.configVersion).toBe('recommendation-config-v1');
  });

  it('does not drop limiting reasons when normalizing the envelope', () => {
    const page = normalizeRecommendationPage({
      data: [],
      limiting_reasons: ['Closed'],
      next_actions: ['Do the roadmap'],
    });
    expect(page.limitingReasons).toEqual(['Closed']);
    expect(page.nextActions).toEqual(['Do the roadmap']);
  });

  it('loads saved and hidden lists without dropping empty-state fields', async () => {
    companyRequest.mockResolvedValue({
      data: [],
      limiting_reasons: ['No eligible recommendations are available for this category.'],
      next_actions: ['Review your career roadmap and complete skill evidence.'],
      meta: { current_page: 1, last_page: 1, total: 0, per_page: 15 },
    });

    const saved = await getSavedRecommendations({ page: 1, perPage: 15 });
    expect(companyRequest).toHaveBeenCalledWith('/api/v1/recommendations/saved?page=1&per_page=15');
    expect(saved.limitingReasons[0]).toMatch(/No eligible recommendations/);

    const hidden = await getHiddenRecommendations({ page: 1, perPage: 15 });
    expect(companyRequest).toHaveBeenCalledWith('/api/v1/recommendations/hidden?page=1&per_page=15');
    expect(hidden.items).toEqual([]);
  });

  it('posts only the published feedback event names', async () => {
    companyRequest.mockResolvedValue({ data: { id: 9, event_type: 'hide' } });
    await submitRecommendationFeedback(11, { eventType: 'hide', reason: '  later  ' });
    expect(companyRequest).toHaveBeenCalledWith('/api/v1/recommendations/11/feedback', {
      method: 'POST',
      body: { event_type: 'hide', reason: 'later' },
    });
    await expect(submitRecommendationFeedback(11, { eventType: 'restore' })).rejects.toMatchObject({ status: 422 });
  });

  it('does not invent rating options when the key is missing', () => {
    expect(normalizeRecommendation({ id: 1, title: 'Role' }).ratingOptions).toEqual([]);
    expect(normalizeRecommendation({ id: 1, title: 'Role' }).saved).toBeNull();
  });
});
