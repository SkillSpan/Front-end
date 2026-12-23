// US-COMP-06 — Candidate Evidence Summary & Comparison (COMP-03/04, BR-03/07/09, AC-03..09, TC-24).
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';

vi.mock('../../../api', async (importOriginal) => ({ ...(await importOriginal()), companyRequest: vi.fn() }));

import * as api from '../../../api';
import { PreferencesProvider } from '../../../preferences/PreferencesContext';
import { STORE_KEY } from '../../../preferences/constants';
import { clearQueryCache } from '../../../cache/queryCache';
import TalentSearch from '../talent/TalentSearch';
import CandidateSummary from '../talent/CandidateSummary';
import TalentCompare from '../talent/TalentCompare';
import TalentLists from '../talent/TalentLists';
import { resetTalentMock, mockHideCandidate } from '../talent/talentApi';
import { compareSelection } from '../talent/selection';
import { resetMockBackend } from '../projects/mockBackend';

function mount(path, { lang, previewState } = {}) {
  if (lang) window.localStorage.setItem(STORE_KEY, JSON.stringify({ lang }));
  return render(
    <PreferencesProvider>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path="/company/talent" element={<TalentSearch demo="full" previewState={previewState} />} />
          <Route path="/company/talent/compare" element={<TalentCompare demo="full" previewState={previewState} />} />
          <Route path="/company/talent/lists" element={<TalentLists demo="full" previewState={previewState} />} />
          <Route path="/company/talent/lists/:listId" element={<TalentLists demo="full" previewState={previewState} />} />
          <Route path="/company/talent/:id" element={<CandidateSummary demo="full" previewState={previewState} />} />
        </Routes>
      </MemoryRouter>
    </PreferencesProvider>,
  );
}

beforeEach(() => { resetTalentMock(); resetMockBackend(); clearQueryCache(); compareSelection.clear(); window.localStorage.clear(); window.sessionStorage.clear(); api.companyRequest.mockReset(); });

describe('Compare route (OpenAPI POST /talent/compare)', () => {
  it('POST /api/v1/talent/compare with student_ids; hidden candidates only counted', async () => {
    const { compareCandidates } = await import('../talent/talentApi');
    api.companyRequest.mockResolvedValue({ data: { evidence_period: { from: '2025-11-04', to: '2026-11-04' }, candidates: [{ id: 1, name: 'A' }, { id: 2, name: 'B' }], removed_count: 1 } });
    const r = await compareCandidates([1, 2, 3]);
    expect(api.companyRequest.mock.calls[0][0]).toBe('/api/v1/talent/compare');
    expect(api.companyRequest.mock.calls[0][1]).toMatchObject({ method: 'POST', body: { student_ids: [1, 2, 3] } });
    expect(r.removedCount).toBe(1);
    expect(r.candidates.map((c) => c.name)).toEqual(['A', 'B']);
  });

  it('posts integer student_ids even when the route ids are strings', async () => {
    const { compareCandidates } = await import('../talent/talentApi');
    api.companyRequest.mockResolvedValue({ data: { students: [{ id: 31, name: 'A' }, { id: 32, name: 'B' }], skills: [], unavailable: [] } });
    await compareCandidates(['31', '32']);
    expect(api.companyRequest.mock.calls[0][1].body).toEqual({ student_ids: [31, 32] });
  });
});

describe('Evidence summary', () => {
  it('separates verified from self-declared skills and shows contribution evidence (AC-03, AC-04)', async () => {
    mount('/company/talent/32');
    expect(await screen.findByRole('heading', { level: 1, name: 'Sara Nasser' })).toBeInTheDocument();
    const skills = screen.getByRole('heading', { name: 'Skills' }).closest('section');
    expect(within(skills).getByRole('heading', { name: 'Verified' })).toBeInTheDocument();
    expect(within(skills).getByRole('heading', { name: 'Self-declared' })).toBeInTheDocument();
    expect(within(skills).getByText('User Research')).toBeInTheDocument();
    expect(screen.getByText('Team role: UX researcher')).toBeInTheDocument();
    expect(screen.getByText(/Ran 12 patient interviews/)).toBeInTheDocument();
    expect(screen.getByText(/agreed to share with companies/)).toBeInTheDocument();
  });
  it('missing evidence is stated, not hidden', async () => {
    mount('/company/talent/38');
    await screen.findByRole('heading', { level: 1, name: 'Mahmoud Saad' });
    expect(screen.getByText('No completed projects shared yet.')).toBeInTheDocument();
    expect(screen.getByText('No evaluations shared yet.')).toBeInTheDocument();
  });
  it('a candidate you may not see is a 404 "not available" (guide: 404, never 403)', async () => {
    mockHideCandidate(33);
    mount('/company/talent/33');
    expect(await screen.findByText('Candidate not available')).toBeInTheDocument();
  });
  it('loading state shows skeletons', async () => {
    const { container } = mount('/company/talent/32', { previewState: 'loading' });
    expect(container.querySelector('[aria-busy="true"]')).toBeTruthy();
    expect(screen.queryByText('Sara Nasser')).not.toBeInTheDocument();
  });
});

describe('Comparison', () => {
  it('needs at least two candidates', async () => {
    mount('/company/talent/compare?ids=31');
    expect(await screen.findByText('Pick candidates to compare')).toBeInTheDocument();
  });
  it('same field set and evidence period for everyone, human-review notice always shown', async () => {
    mount('/company/talent/compare?ids=31,32');
    expect(await screen.findByText(/Evidence period:/)).toBeInTheDocument();
    expect(screen.getByText('For human review only')).toBeInTheDocument();
    const table = screen.getByRole('table');
    const headers = within(table).getAllByRole('columnheader');
    expect(headers).toHaveLength(3);
    // Every skill row exists for both candidates; a missing one says "No evidence".
    const row = within(table).getByRole('rowheader', { name: 'User Research' }).closest('tr');
    expect(within(row).getAllByRole('cell')).toHaveLength(2);
    expect(within(row).getByText('No evidence')).toBeInTheDocument();
    const laravel = within(table).getByRole('rowheader', { name: 'Laravel' }).closest('tr');
    expect(within(laravel).getByText('4/5')).toBeInTheDocument();
  });
  it('a candidate who became hidden is removed and only counted (TC-24)', async () => {
    mount('/company/talent/compare?ids=31,32', { previewState: 'hidden' });
    expect(await screen.findByText('Candidates no longer available: 1')).toBeInTheDocument();
    expect(within(screen.getByRole('table')).getAllByRole('columnheader')).toHaveLength(3);
  });
  it('removing one of two leaves the "not enough" state', async () => {
    mount('/company/talent/compare?ids=31,32');
    await screen.findByRole('table');
    fireEvent.click(screen.getByRole('button', { name: 'Remove Rami Haddad from comparison' }));
    expect(await screen.findByText('Pick candidates to compare')).toBeInTheDocument();
  });
  it('error state', async () => {
    mount('/company/talent/compare?ids=31,32', { previewState: 'error' });
    expect(await screen.findByRole('button', { name: /Retry|Try again/i })).toBeInTheDocument();
  });
});

const OPENAPI_PROFILE = {
  id: 42,
  name: 'Lena Kim',
  career_role: { id: 1, slug: 'backend-engineer', title: 'Backend Engineer' },
  specialization: 'Computer Science',
  university_name: 'Cairo University',
  bio: 'Final-year CS student focused on backend APIs.',
  availability: 'full_time',
  contactable: false,
  skills: [{ name: 'Laravel', level: 3.5, max_level: 5, verified: true }],
  projects: [{ id: 55, title: 'E-Commerce Platform Rebuild', type: 'simulation', role: 'Frontend Lead', sponsor_org: 'Acme Software', state: 'completed', joined_at: '2026-01-15', left_at: '2026-05-20' }],
  evaluation: { authorized: true, evaluations_count: 3, overall_rating: 4.5, reviewed_at: '2026-06-01', criteria_scores: [{ key: 'quality', score: 4.6 }] },
};

function mockLiveCompany(path) {
  if (path === '/api/v1/talent/42') return { data: OPENAPI_PROFILE };
  if (String(path).includes('/notes')) return { data: [] };
  if (path === '/api/v1/talent/lists') return { data: [] };
  if (String(path).startsWith('/api/v1/company/projects')) return { data: [] };
  return { data: [] };
}

function mountLive(path, { lang } = {}) {
  if (lang) window.localStorage.setItem(STORE_KEY, JSON.stringify({ lang }));
  return render(
    <PreferencesProvider>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path="/company/talent/compare" element={<TalentCompare />} />
          <Route path="/company/talent/:id" element={<CandidateSummary />} />
        </Routes>
      </MemoryRouter>
    </PreferencesProvider>,
  );
}

describe('OpenAPI profile shape', () => {
  it('maps published profile keys without inventing verification or evaluation rows', async () => {
    const { normalizeCandidate } = await import('../talent/talentApi');
    const row = normalizeCandidate(OPENAPI_PROFILE);
    expect(row.careerRole).toBe('Backend Engineer');
    expect(row.contactAllowed).toBe(false);
    expect(row.projects[0]).toMatchObject({ title: 'E-Commerce Platform Rebuild', teamRole: 'Frontend Lead', verified: null, contribution: null });
    expect(row.evaluations).toBeNull();
    expect(row.evaluation).toMatchObject({ authorized: true, count: 3, overallRating: 4.5 });
    expect(row.evaluation.criteria[0]).toEqual({ key: 'quality', score: 4.6 });
  });

  it('calls GET /api/v1/talent/{student}, never the unpublished summary path', async () => {
    const { getCandidate } = await import('../talent/talentApi');
    api.companyRequest.mockResolvedValue({ data: OPENAPI_PROFILE });
    await getCandidate(42);
    expect(api.companyRequest.mock.calls[0][0]).toBe('/api/v1/talent/42');
    expect(api.companyRequest.mock.calls.some((call) => String(call[0]).includes('/candidates/'))).toBe(false);
  });

  it('renders the published profile on the live summary screen', async () => {
    api.companyRequest.mockImplementation(async (path) => mockLiveCompany(path));
    mountLive('/company/talent/42');
    expect(await screen.findByRole('heading', { level: 1, name: 'Lena Kim' })).toBeInTheDocument();
    expect(screen.getByText('Final-year CS student focused on backend APIs.')).toBeInTheDocument();
    expect(screen.getByText('Team role: Frontend Lead')).toBeInTheDocument();
    expect(screen.getByText('Sponsor: Acme Software')).toBeInTheDocument();
    const projects = screen.getByRole('heading', { name: 'Project evidence' }).closest('section');
    expect(within(projects).queryByText('Self-declared')).not.toBeInTheDocument();
    expect(within(projects).queryByText('Verified')).not.toBeInTheDocument();
    expect(within(projects).queryByText(/Contribution:/)).not.toBeInTheDocument();
    expect(screen.getByText('Finalized evaluations')).toBeInTheDocument();
    expect(screen.getByText('Quality')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Invite or message' })).toBeDisabled();
  });

  it('a live 404 stays the not-available card and does not disclose the student', async () => {
    api.companyRequest.mockRejectedValue({ status: 404, message: 'No discoverable student with that id.' });
    mountLive('/company/talent/99');
    expect(await screen.findByText('Candidate not available')).toBeInTheDocument();
    expect(screen.queryByText(/No discoverable student/)).not.toBeInTheDocument();
  });
});

describe('Arabic summary', () => {
  it('renders Arabic labels and sets RTL', async () => {
    mount('/company/talent/32', { lang: 'ar' });
    expect(await screen.findByRole('heading', { name: 'المهارات' })).toBeInTheDocument();
    expect(document.documentElement.dir).toBe('rtl');
  });
});
