import './setupReact';
import { describe, it, expect } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import EvidenceDetail from '../EvidenceDetail';
import { mapEvidenceRecord } from '../lib/evidenceApi';

const ANALYSIS = {
  source: 'ai',
  summary: 'A Laravel shop API with order handling and feature tests.',
  tech_stack: ['PHP', 'Laravel', 'MySQL'],
  strengths: ['Has feature tests', 'Clear controller layout'],
  concerns: ['No CI configuration'],
  questions: ['How do you validate order payloads?', 'Why did you choose MySQL?'],
  repo: { full_name: 'acme/shop', stars: 12, language: 'PHP', pushed_at: '2026-12-01T00:00:00Z' },
};

const RECORD = {
  id: 7,
  skill: 'PHP',
  type: 'github',
  url: 'https://github.com/acme/shop',
  description: 'Shop API I built with Laravel.',
  status: 'pending',
  submittedAt: '2026-12-01',
  confidence: 40,
};

describe('GitHub evidence AI analysis', () => {
  it('maps ai_analysis from the API onto the record', () => {
    const mapped = mapEvidenceRecord({ ...RECORD, ai_analysis: ANALYSIS });
    expect(mapped.analysis).toEqual(ANALYSIS);
  });

  it('maps a missing ai_analysis to null', () => {
    expect(mapEvidenceRecord(RECORD).analysis).toBeNull();
  });

  it('shows summary, stack, strengths, concerns and reviewer questions', () => {
    render(<EvidenceDetail record={{ ...RECORD, analysis: ANALYSIS }} />);

    expect(screen.getByTestId('evidence-ai-analysis')).toBeTruthy();
    const card = screen.getByTestId('evidence-ai-analysis');
    expect(screen.getByText(ANALYSIS.summary)).toBeTruthy();
    expect(within(card).getByText('Laravel')).toBeTruthy();
    expect(within(card).getByText('Has feature tests')).toBeTruthy();
    expect(within(card).getByText('No CI configuration')).toBeTruthy();
    expect(within(card).getByText('How do you validate order payloads?')).toBeTruthy();
    expect(within(card).getByText(/acme\/shop/)).toBeTruthy();
  });

  it('renders nothing extra when there is no analysis', () => {
    render(<EvidenceDetail record={{ ...RECORD, analysis: null }} />);
    expect(screen.queryByTestId('evidence-ai-analysis')).toBeNull();
  });
});
