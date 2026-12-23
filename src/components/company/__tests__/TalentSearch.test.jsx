// US-COMP-05 — Consent-Aware Talent Search & Ranking (COMP-01/02, BR-02/05/12, ADL-17, AC-02/07/12).
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor, within } from '@testing-library/react';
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

const names = () => screen.getAllByRole('listitem').filter((li) => li.classList.contains('cw-tl-card')).map((li) => within(li).getAllByRole('button')[0].textContent);

describe('Guide routes (COMPANY_FRONTEND_A_TO_Z §7)', () => {
  it('GET /talent with the guide parameter names, GET /talent/filters, GET /talent/{student}', async () => {
    const { searchTalent, getTalentFilterOptions, getCandidate } = await import('../talent/talentApi');
    api.companyRequest.mockResolvedValue({ success: true, data: [{ id: 31, name: 'Lina H.', career_role: 'Backend Developer', readiness: { score: 78, band: 'near_ready' }, top_skills: [] }], meta: { current_page: 1, last_page: 3, per_page: 8, total: 42 } });
    const page = await searchTalent({ search: 'lin', role: 'backend-developer', minReadiness: '60', sort: 'readiness', page: 2 });
    expect(api.companyRequest.mock.calls[0][0]).toBe('/api/v1/talent?search=lin&career_role=backend-developer&min_readiness=60&sort=readiness&page=2&per_page=8');
    expect(page.items[0]).toMatchObject({ id: 31, name: 'Lina H.', careerRole: 'Backend Developer', readiness: { score: 78, band: 'near_ready' } });
    expect(page.total).toBe(42);

    api.companyRequest.mockResolvedValue({ success: true, data: { career_roles: [{ id: 3, title: 'Backend Developer', slug: 'backend-developer' }], readiness_bands: ['developing'] } });
    const f = await getTalentFilterOptions();
    expect(api.companyRequest.mock.calls[1][0]).toBe('/api/v1/talent/filters');
    expect(f.careerRoles[0].slug).toBe('backend-developer');
    expect(f.skills).toBeNull(); // extra COMP-01 filters only when the backend lists them

    api.companyRequest.mockResolvedValue({ success: true, data: { id: 31, name: 'Lina H.', top_skills: [] } });
    await getCandidate(31);
    expect(api.companyRequest.mock.calls[2][0]).toBe('/api/v1/talent/31');

    api.companyRequest.mockResolvedValue({ success: true, data: [], meta: { current_page: 1, last_page: 1, per_page: 8, total: 0 } });
    await searchTalent({ extra: { skills: '101', locations: 'Gaza' }, projectId: '' });
    expect(api.companyRequest.mock.calls[3][0]).toBe('/api/v1/talent?sort=readiness&page=1&per_page=8');
    expect(api.companyRequest.mock.calls[3][0]).not.toMatch(/skills|location|language|availability|\/talent\/search/);

    await searchTalent({ projectId: '12', sort: 'recent' });
    expect(api.companyRequest.mock.calls[4][0]).toBe('/api/v1/talent?project_id=12&page=1&per_page=8');
  });
  it('an unsupported sort is a 422, never silently ignored', async () => {
    const { searchTalent } = await import('../talent/talentApi');
    await expect(searchTalent({ sort: 'salary' }, { preview: true })).rejects.toMatchObject({ status: 422, code: 'VALIDATION_ERROR' });
  });
});

describe('Talent search screen', () => {
  it('ranks by readiness with deterministic ties and shows rank, band, verified skills and evidence counts', async () => {
    mount('/company/talent');
    expect(await screen.findByText('Rami Haddad')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: '12 candidates' })).toBeInTheDocument();
    expect(names().slice(0, 3)).toEqual(['Rami Haddad', 'Sara Nasser', 'Basel Nofal']);
    const card = screen.getByText('Rami Haddad').closest('li');
    expect(within(card).getByText('#1')).toBeInTheDocument();
    expect(within(card).getByText('Highly ready')).toBeInTheDocument();
    expect(within(card).getByText('Projects: 2')).toBeInTheDocument();
    expect(within(card).getAllByText('Verified').length).toBeGreaterThan(0); // AC-03 labelled, not colour only
    expect(within(card).getByText('Self-declared')).toBeInTheDocument();
  });
  it('never lists a candidate who withdrew consent (BR-02, BR-05)', async () => {
    mockHideCandidate(32);
    mount('/company/talent');
    await screen.findByText('Rami Haddad');
    expect(screen.queryByText('Sara Nasser')).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { name: '11 candidates' })).toBeInTheDocument();
  });
  it('filters by career role and minimum readiness from the URL', async () => {
    mount('/company/talent?role=ux-ui-designer&min=60');
    await waitFor(() => expect(screen.getByRole('heading', { name: '2 candidates' })).toBeInTheDocument());
    expect(names()).toEqual(['Sara Nasser', 'Omar Khalil']);
  });
  it('shows the rank rationale with factors and missing-evidence limitations (COMP-02, AC-07)', async () => {
    mount('/company/talent');
    await screen.findByText('Ahmad Jaber');
    const card = screen.getByText('Ahmad Jaber').closest('li');
    fireEvent.click(within(card).getByRole('button', { name: /Why this rank/ }));
    expect(within(card).getByText('Verified skills')).toBeInTheDocument();
    expect(within(card).getByText(/No completed projects/)).toBeInTheDocument();
    expect(within(card).getByText(/makes no hiring decision/)).toBeInTheDocument();
  });
  it('no match → empty state with permitted filter adjustments (BR-12)', async () => {
    mount('/company/talent?role=backend-developer&min=90');
    expect(await screen.findByText('No candidates match')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Any readiness' }));
    expect(await screen.findByText('Rami Haddad')).toBeInTheDocument();
  });
  it('compare tray: at most 4, Compare needs 2', async () => {
    mount('/company/talent');
    await screen.findByText('Rami Haddad');
    const boxes = screen.getAllByRole('checkbox', { name: 'Compare' });
    fireEvent.click(boxes[0]);
    expect(screen.getByText('1 of 4 selected')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Compare (1)' })).toBeDisabled();
    [1, 2, 3].forEach((i) => fireEvent.click(boxes[i]));
    expect(screen.getByText('4 of 4 selected')).toBeInTheDocument();
    expect(boxes[4]).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Compare (4)' })).toBeEnabled();
  });
  it('saves a candidate to a new list from a result card (US-COMP-07 Scenario 1)', async () => {
    mount('/company/talent');
    await screen.findByText('Rami Haddad');
    fireEvent.click(within(screen.getByText('Rami Haddad').closest('li')).getByRole('button', { name: 'Save to list' }));
    const dlg = await screen.findByRole('dialog');
    fireEvent.click(within(dlg).getByLabelText('New list'));
    fireEvent.click(within(dlg).getByRole('button', { name: 'Create list' }));
    expect(await within(dlg).findByText('Give the list a name.')).toBeInTheDocument();
    fireEvent.change(within(dlg).getByLabelText(/List name/), { target: { value: 'Backend shortlist' } });
    fireEvent.click(within(dlg).getByRole('button', { name: 'Create list' }));
    expect(await screen.findByText('Saved to “Backend shortlist”')).toBeInTheDocument();
  });
  it('is gated without talent permission', async () => {
    mount('/company/talent', { previewState: 'readonly' });
    expect(await screen.findByText('Talent search isn’t available for your role')).toBeInTheDocument();
    expect(screen.queryByRole('checkbox')).not.toBeInTheDocument();
  });
  it('error state offers Retry', async () => {
    mount('/company/talent', { previewState: 'error' });
    expect(await screen.findByRole('button', { name: /Retry|Try again/i })).toBeInTheDocument();
  });
  it('maps an OpenAPI list row without inventing missing evidence fields', async () => {
    const { normalizeCandidateRow } = await import('../talent/talentApi');
    const row = normalizeCandidateRow({
      id: 42,
      name: 'Lena Kim',
      career_role: { id: 1, slug: 'backend-engineer', title: 'Backend Engineer' },
      availability: 'full_time',
      rank: 2,
      match_score: 81.5,
      readiness: { score: 78.5, band: 'near_ready' },
      top_skills: [{ name: 'Laravel', level: 3.5, max_level: 5, verified: true }],
      rationale: { factors: [{ key: 'verified_skills', weight: 0.4, contribution: 20, evidence: 'Laravel' }], limitations: ['no_projects'], version: 'rank-v1' },
    });
    expect(row.careerRole).toBe('Backend Engineer');
    expect(row.topSkills[0]).toMatchObject({ name: 'Laravel', level: 3.5, maxLevel: 5, verified: true });
    expect(row.rank).toBe(2);
    expect(row.matchScore).toBe(81.5);
    expect(row.projectsCount).toBeNull();
    expect(row.evaluationsCount).toBeNull();
    expect(row.updatedAt).toBeNull();
    expect(row.rationale.factors[0].key).toBe('verified_skills');
    expect(normalizeCandidateRow({ id: 1, career_role: 'Backend Developer' }).careerRole).toBe('Backend Developer');
    expect(normalizeCandidateRow({ id: 1, rationale: { score: 10 } }).rationale).toBeNull();
  });

  it('Arabic strings', async () => {
    mount('/company/talent', { lang: 'ar' });
    expect(await screen.findByRole('heading', { name: 'عدد المرشحين: 12' })).toBeInTheDocument();
    expect(screen.getAllByText('جاهز بدرجة عالية').length).toBeGreaterThan(0);
  });
});

const OPENAPI_ROW = {
  id: 42,
  name: 'Lena Kim',
  career_role: { id: 1, slug: 'backend-engineer', title: 'Backend Engineer' },
  availability: 'full_time',
  rank: 2,
  match_score: 81.5,
  readiness: { score: 78.5, band: 'near_ready' },
  top_skills: [{ name: 'Laravel', level: 3.5, max_level: 5, verified: true }],
  rationale: { factors: [{ key: 'verified_skills', weight: 0.4, contribution: 20, evidence: 'Laravel' }], limitations: ['no_projects'], version: 'rank-v1' },
};

function liveTalentRequest(path) {
  const p = String(path);
  if (p.startsWith('/api/v1/talent/filters')) {
    return Promise.resolve({ success: true, data: { career_roles: [{ id: 1, slug: 'backend-engineer', title: 'Backend Engineer' }], readiness_bands: ['near_ready'] } });
  }
  if (p.startsWith('/api/v1/talent?') || p === '/api/v1/talent') {
    return Promise.resolve({ success: true, data: [OPENAPI_ROW], meta: { current_page: 1, last_page: 1, per_page: 8, total: 1, ranking_version: null } });
  }
  if (p.startsWith('/api/v1/company/projects')) {
    return Promise.resolve({ success: true, data: [{ id: 12, title: 'Inventory API', status: 'open' }], meta: { current_page: 1, last_page: 1, per_page: 50, total: 1 } });
  }
  if (p.startsWith('/api/v1/talent/lists')) return Promise.resolve({ data: [] });
  return Promise.resolve({ data: [] });
}

describe('Talent search — OpenAPI list payload', () => {
  function mountLive(path) {
    return render(
      <PreferencesProvider>
        <MemoryRouter initialEntries={[path]}>
          <Routes>
            <Route path="/company/talent" element={<TalentSearch />} />
          </Routes>
        </MemoryRouter>
      </PreferencesProvider>,
    );
  }

  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn(() => Promise.reject(new Error('dashboard fetch unused'))));
    api.companyRequest.mockImplementation(liveTalentRequest);
  });
  afterEach(() => { vi.unstubAllGlobals(); });

  it('renders published card fields and not-available missing evidence', async () => {
    mountLive('/company/talent');
    expect(await screen.findByText('Lena Kim')).toBeInTheDocument();
    const card = screen.getByText('Lena Kim').closest('li');
    expect(within(card).getByText('#2')).toBeInTheDocument();
    expect(within(card).getByText(/Backend Engineer/)).toBeInTheDocument();
    expect(within(card).getByText('3.5/5')).toBeInTheDocument();
    expect(within(card).getByText('Projects: not available')).toBeInTheDocument();
    expect(within(card).getByText('Evaluations: not available')).toBeInTheDocument();
    expect(within(card).getByText('Updated: not available')).toBeInTheDocument();
    expect(within(card).getByText('Match score: 81.5')).toBeInTheDocument();
    expect(screen.queryByText('Verified skill')).not.toBeInTheDocument();
    expect(await screen.findByLabelText('Rank for project')).toBeInTheDocument();
    const talentCalls = api.companyRequest.mock.calls.map((c) => c[0]).filter((p) => String(p).startsWith('/api/v1/talent'));
    expect(talentCalls.some((p) => String(p).includes('/talent/search'))).toBe(false);
    expect(talentCalls.some((p) => /[?&](skills|location|language|availability)=/.test(String(p)))).toBe(false);
  });

  it('sends project_id and ignores sort while a project is selected', async () => {
    mountLive('/company/talent?project=12&sort=recent');
    expect(await screen.findByText('Lena Kim')).toBeInTheDocument();
    expect(screen.getByText('Sort is ignored while ranking for a project.')).toBeInTheDocument();
    expect(screen.getByLabelText('Sort')).toBeDisabled();
    const listCalls = api.companyRequest.mock.calls.map((c) => String(c[0])).filter((p) => p.startsWith('/api/v1/talent?'));
    expect(listCalls.some((p) => p.includes('project_id=12'))).toBe(true);
    expect(listCalls.some((p) => p.includes('sort='))).toBe(false);
  });
});
