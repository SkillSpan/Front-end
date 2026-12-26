import './setupReact';
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import EvidenceStatus from '../EvidenceStatus';
import EvidenceDetail from '../EvidenceDetail';
import ReviewerDashboard from '../ReviewerDashboard';
import { mapEvidenceRecord } from '../lib/evidenceApi';

// US-REL-01 AC-05 (task 11/13): evidence text from the API renders as text,
// and only an https URL ever reaches an href.

const XSS = '<img src=x onerror=alert(1)>';

const unsafe = mapEvidenceRecord({
  id: 1,
  skill: { id: 3, name: 'Go' },
  evidence_type: 'github',
  reference: 'javascript:alert(1)',
  description: XSS,
  verification_status: 'pending',
});
const safe = mapEvidenceRecord({
  id: 2,
  skill: { id: 4, name: 'PHP' },
  evidence_type: 'github',
  evidence_url: 'https://github.com/acme/shop',
  description: 'Shop API',
  verification_status: 'pending',
});

const hrefs = (container) => [...container.querySelectorAll('a[href]')].map((a) => a.getAttribute('href'));

describe('evidence links', () => {
  it('maps `link` to an https URL or null', () => {
    expect(unsafe.link).toBeNull();
    expect(unsafe.url).toBe('javascript:alert(1)');
    expect(safe.link).toBe('https://github.com/acme/shop');
    expect(mapEvidenceRecord({ id: 3, evidence_url: 'http://example.com/x' }).link).toBeNull();
    expect(mapEvidenceRecord({ id: 4, reference: 'evidence/AbC123.jpg' }).link).toBeNull();
  });

  it('Evidence Status links only the https record and shows the rest as text', () => {
    const { container } = render(<EvidenceStatus evidence={[unsafe, safe]} />);
    expect(screen.getByText(XSS)).toBeTruthy();
    expect(screen.getByText('javascript:alert(1)').closest('a')).toBeNull();
    expect(container.querySelector('img[src="x"]')).toBeNull();
    expect(hrefs(container)).toEqual(['https://github.com/acme/shop']);
  });

  it('Evidence Detail and the reviewer queue never link an unsafe reference', () => {
    const detail = render(<EvidenceDetail record={unsafe} />);
    expect(hrefs(detail.container).some((href) => /^\s*javascript:/i.test(href))).toBe(false);
    expect(detail.getByText(XSS)).toBeTruthy();
    detail.unmount();

    const reviewer = render(<ReviewerDashboard evidence={[unsafe]} />);
    expect(hrefs(reviewer.container).some((href) => /^\s*javascript:/i.test(href))).toBe(false);
    expect(reviewer.queryByRole('link', { name: /Open/ })).toBeNull();
    expect(reviewer.container.querySelector('img[src="x"]')).toBeNull();
  });
});

// The evidence record has no confidence field, so the screen must not invent one.
it.each(['pending', 'verified', 'rejected', 'revision'])('Evidence Detail shows no made-up percentage (%s)', (verification_status) => {
  const { container } = render(<EvidenceDetail record={mapEvidenceRecord({ id: 5, skill: { id: 4, name: 'PHP' }, description: 'Shop API', verification_status })} />);
  expect(container.textContent).not.toMatch(/\d\s*%/);
});

it('Evidence Detail shows the reviewer note even without a review date or reviewer name', () => {
  render(<EvidenceDetail record={mapEvidenceRecord({ id: 6, skill: { id: 4, name: 'PHP' }, description: 'Shop API', verification_status: 'rejected', reviewer_notes: 'The repository is private.' })} />);
  expect(screen.getByText('The repository is private.')).toBeTruthy();
});
