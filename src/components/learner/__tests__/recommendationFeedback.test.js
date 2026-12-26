import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../../../api', () => ({
  companyRequest: vi.fn(),
}));

import { companyRequest } from '../../../api';
import {
  EVENT_TYPES,
  getHiddenRecommendations,
  getSavedRecommendations,
  REPORT_CATEGORIES,
  sendRecommendationEvent,
  submitRecommendationReport,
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

  it('saves through /events with the same idempotency key in the header and the body', async () => {
    companyRequest.mockResolvedValue({ data: { id: 1, status: 'saved' } });
    const attempt = { key: 'save-1', timestamp: '2026-12-26T08:00:00.000Z' };
    await sendRecommendationEvent({ id: 11, algorithmVersion: 'recommendation-engine-v1' }, 'save', { attempt });
    expect(companyRequest).toHaveBeenCalledWith('/api/v1/recommendations/11/events', {
      method: 'POST',
      headers: { 'Idempotency-Key': 'save-1' },
      body: {
        event_type: 'save',
        version: 'recommendation-engine-v1',
        idempotency_key: 'save-1',
        timestamp: '2026-12-26T08:00:00.000Z',
      },
    });
  });

  it('sends a report with the documented fields and the required header', async () => {
    companyRequest.mockResolvedValue({ data: { id: 5, status: 'open' } });
    expect(REPORT_CATEGORIES).toEqual(['unsafe', 'irrelevant', 'unfair']);
    const item = { id: 11, algorithmVersion: 'recommendation-engine-v1' };
    expect(await submitRecommendationReport(item, { category: 'unfair', comment: '  why  ', key: 'report-1' })).toEqual({ id: 5, status: 'open' });
    expect(companyRequest).toHaveBeenCalledWith('/api/v1/recommendations/11/reports', {
      method: 'POST',
      headers: { 'Idempotency-Key': 'report-1' },
      body: { version: 'recommendation-engine-v1', category: 'unfair', idempotency_key: 'report-1', comment: 'why' },
    });
    await submitRecommendationReport(item, { category: 'unsafe', comment: ' ' });
    expect(companyRequest.mock.calls[1][1].body).not.toHaveProperty('comment');
  });

  it('sends the hide reason, and only the confirmed event names', async () => {
    companyRequest.mockResolvedValue({ data: { status: 'hidden' } });
    expect(EVENT_TYPES).toEqual(['save', 'hide', 'restore', 'rating']);
    const item = { id: 11, algorithmVersion: 'recommendation-engine-v1' };
    await sendRecommendationEvent(item, 'hide', { reason: '  later  ' });
    expect(companyRequest.mock.calls[0][1].body).toMatchObject({ event_type: 'hide', reason: 'later' });
    await sendRecommendationEvent(item, 'restore', { reason: '' });
    expect(companyRequest.mock.calls[1][1].body).not.toHaveProperty('reason');
    await sendRecommendationEvent(item, 'rating', { rating: 4 });
    expect(companyRequest.mock.calls[2][1].body).toMatchObject({ event_type: 'rating', rating: 4 });
    await expect(sendRecommendationEvent(item, 'decline')).rejects.toMatchObject({ status: 422 });
    expect(companyRequest).toHaveBeenCalledTimes(3);
  });
});
