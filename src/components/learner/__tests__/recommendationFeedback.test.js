import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../../../api', () => ({
  companyRequest: vi.fn(),
}));

import { companyRequest } from '../../../api';
import {
  FEEDBACK_EVENT_TYPES,
  getHiddenRecommendations,
  getSavedRecommendations,
  submitRecommendationFeedback,
} from '../recommendationsApi';

beforeEach(() => {
  companyRequest.mockReset();
});

describe('recommendation feedback api', () => {
  it('uses the confirmed saved and hidden paths', async () => {
    companyRequest.mockResolvedValue({ data: [], meta: { current_page: 1, last_page: 1, total: 0 } });
    await getSavedRecommendations({ page: 2, perPage: 10 });
    await getHiddenRecommendations({ page: 1, perPage: 15 });
    expect(companyRequest).toHaveBeenNthCalledWith(1, '/api/v1/recommendations/saved?page=2&per_page=10');
    expect(companyRequest).toHaveBeenNthCalledWith(2, '/api/v1/recommendations/hidden?page=1&per_page=15');
  });

  it('sends save without inventing extra event names', async () => {
    companyRequest.mockResolvedValue({ success: true });
    expect(FEEDBACK_EVENT_TYPES).toEqual(['save', 'hide', 'decline']);
    await submitRecommendationFeedback(11, { eventType: 'save' });
    expect(companyRequest).toHaveBeenCalledWith('/api/v1/recommendations/11/feedback', {
      method: 'POST',
      body: { event_type: 'save' },
    });
  });
});
