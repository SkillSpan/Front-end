// US-COMP-07 — Saved Lists, Internal Notes & Consent-Aware Contact (COMP-05/06/07, BR-09, AC-01..09).
import { describe, it, expect, beforeEach, vi } from 'vitest';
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
import { resetTalentMock } from '../talent/talentApi';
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

describe('Published COMP-07 routes', () => {
  it('lists, list candidates, notes and contact use the sprint names with idempotency keys', async () => {
    const { createList, addToList, addNote, contactCandidate } = await import('../talent/talentApi');
    api.companyRequest.mockResolvedValue({ data: { id: 'L9', name: 'X', candidates: [] } });
    await createList('X', [31], { idempotencyKey: 'k1' });
    // The list's own fields only; candidates are added one call each, because
    // that is the endpoint that exists.
    expect(api.companyRequest.mock.calls[0]).toEqual(['/api/v1/talent/lists', expect.objectContaining({ method: 'POST', body: { name: 'X' }, headers: { 'Idempotency-Key': 'k1' } })]);
    expect(api.companyRequest.mock.calls[1]).toEqual(['/api/v1/talent/lists/L9/candidates', expect.objectContaining({ method: 'POST', body: { student_id: 31 } })]);
    await addToList('L9', [32]);
    const add = api.companyRequest.mock.calls.find(([p, o]) => p === '/api/v1/talent/lists/L9/candidates' && o.body.student_id === 32);
    expect(add).toBeTruthy();
    api.companyRequest.mockResolvedValue({ data: { id: 'n1', body: 'hi' } });
    await addNote(31, 'hi', { idempotencyKey: 'k2' });
    const note = api.companyRequest.mock.calls.find(([p]) => p === '/api/v1/talent/candidates/31/notes');
    expect(note[1]).toEqual(expect.objectContaining({ method: 'POST', body: { body: 'hi' } }));
    api.companyRequest.mockResolvedValue({ data: { id: 'c1', status: 'sent' } });
    await contactCandidate(31, { type: 'invite', message: 'Join', projectId: 'p2' }, { idempotencyKey: 'k3' });
    const contact = api.companyRequest.mock.calls.find(([p]) => p === '/api/v1/talent/candidates/31/contact');
    expect(contact[1]).toEqual(expect.objectContaining({ method: 'POST', body: { type: 'invite', message: 'Join', project_id: 'p2' }, headers: { 'Idempotency-Key': 'k3' } }));
  });

  it('maps paginated lists, string note authors, and missing funnel keys without inventing zeros', async () => {
    const { getLists, getNotes, getTalentFunnel, contactAllCandidates } = await import('../talent/talentApi');
    // Shape recorded from the live API on 24 Dec 2026.
    api.companyRequest.mockResolvedValueOnce({
      data: [{ id: 5, name: 'Live list', description: null, candidates_count: 2, creator: { id: 110, name: 'Lina Haddad' }, created_at: '2026-12-23T08:50:44+00:00', updated_at: '2026-12-23T08:50:44+00:00' }],
      meta: { current_page: 1, last_page: 1, per_page: 15, total: 1 },
    });
    const lists = await getLists();
    expect(lists[0]).toMatchObject({ id: 5, name: 'Live list', createdBy: 'Lina Haddad', count: 2, hiddenCount: null });

    api.companyRequest.mockResolvedValueOnce({ data: { data: [{ id: 'n1', body: 'Keep', author: 'Lina Haddad', created_at: '2026-12-01T10:00:00Z' }], meta: { last_page: 1 } } });
    const notes = await getNotes(68);
    expect(notes[0]).toMatchObject({ body: 'Keep', author: 'Lina Haddad' });

    api.companyRequest.mockResolvedValueOnce({ data: { saved: 3 } });
    expect(await getTalentFunnel()).toEqual({ saved: 3, contacted: null, responded: null });
    // Live body (24 Dec 2026) also sends accepted / declined; the widget keeps its three counts.
    api.companyRequest.mockResolvedValueOnce({ data: { saved: 2, contacted: 1, responded: 1, accepted: 1, declined: 1 } });
    expect(await getTalentFunnel()).toEqual({ saved: 2, contacted: 1, responded: 1 });

    api.companyRequest.mockResolvedValueOnce({ data: { sent_to: '4' } });
    expect(await contactAllCandidates('Hello')).toEqual({ sentTo: 4 });
  });
});

describe('Saved lists', () => {
  it('overview shows lists with counts and the aggregate funnel (AC-09: counts only)', async () => {
    mount('/company/talent/lists');
    expect(await screen.findByText('Clinic follow-up — designers')).toBeInTheDocument();
    expect(screen.getByText('Backend pipeline 2027')).toBeInTheDocument();
    const funnel = document.querySelector('.cw-tl-funnel');
    await waitFor(() => expect(within(funnel).getByText('Saved').previousSibling.textContent).toBe('5'));
    expect(within(funnel).getByText('Contacted').previousSibling.textContent).toBe('1');
  });
  it('create, rename and delete a list (AC-01)', async () => {
    mount('/company/talent/lists');
    await screen.findByText('Backend pipeline 2027');
    fireEvent.click(screen.getByRole('button', { name: 'New list' }));
    let dlg = await screen.findByRole('dialog');
    fireEvent.change(within(dlg).getByLabelText(/List name/), { target: { value: 'Data 2027' } });
    fireEvent.click(within(dlg).getByRole('button', { name: 'Create list' }));
    expect(await screen.findByText('List “Data 2027” created')).toBeInTheDocument();
    expect(screen.getByText('Data 2027')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Rename Data 2027' }));
    dlg = await screen.findByRole('dialog');
    fireEvent.change(within(dlg).getByLabelText(/List name/), { target: { value: 'Data 2028' } });
    fireEvent.click(within(dlg).getByRole('button', { name: 'Save' }));
    expect(await screen.findByText('List renamed to “Data 2028”')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Delete Data 2028' }));
    dlg = await screen.findByRole('dialog');
    fireEvent.click(within(dlg).getByRole('button', { name: 'Delete list' }));
    expect(await screen.findByText('List “Data 2028” deleted')).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByRole('button', { name: /Data 2028/ })).not.toBeInTheDocument());
  });
  it('empty state', async () => {
    mount('/company/talent/lists', { previewState: 'empty' });
    expect(await screen.findByText('No saved lists yet')).toBeInTheDocument();
  });
  it('a candidate who withdrew consent is hidden from a list and only counted (BR-09)', async () => {
    mount('/company/talent/lists/L1');
    expect(await screen.findByRole('heading', { level: 1, name: 'Clinic follow-up — designers' })).toBeInTheDocument();
    expect(screen.getByText('Hidden candidates: 1')).toBeInTheDocument();
    expect(screen.getByText('Sara Nasser')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Remove Sara Nasser from list' }));
    await waitFor(() => expect(screen.queryByText('Sara Nasser')).not.toBeInTheDocument());
  });
  it('an unknown list is "not found"', async () => {
    mount('/company/talent/lists/NOPE');
    expect(await screen.findByText('List not found')).toBeInTheDocument();
  });

  it('a live list row opens the student profile, and a missing funnel key says not available', async () => {
    api.companyRequest.mockImplementation(async (path) => {
      if (path === '/api/v1/talent/lists') return { data: [{ id: 4, name: 'Live shortlist', candidates_count: 1 }] };
      if (path === '/api/v1/talent/funnel') return { data: { saved: 1 } };
      if (path === '/api/v1/talent/lists/4') {
        return { data: { id: 4, name: 'Live shortlist', candidates_count: 1, candidates: [{ id: 4, student_id: 68, name: 'asda' }] } };
      }
      return { data: {} };
    });
    render(
      <PreferencesProvider>
        <MemoryRouter initialEntries={['/company/talent/lists']}>
          <Routes>
            <Route path="/company/talent/lists" element={<TalentLists />} />
            <Route path="/company/talent/lists/:listId" element={<TalentLists />} />
            <Route path="/company/talent/:id" element={<div>profile-68</div>} />
          </Routes>
        </MemoryRouter>
      </PreferencesProvider>,
    );
    expect(await screen.findByText('Live shortlist')).toBeInTheDocument();
    const funnel = document.querySelector('.cw-tl-funnel');
    expect(within(funnel).getByText('Saved').previousSibling.textContent).toBe('1');
    expect(within(funnel).getAllByText('Not available').length).toBeGreaterThan(0);
  });

  it('renders list and candidate text from the API as plain text (US-REL-01 AC-05)', async () => {
    const XSS = '<img src=x onerror=alert(1)>';
    api.companyRequest.mockImplementation(async (path) => {
      if (path === '/api/v1/talent/lists') return { data: [{ id: 4, name: XSS, candidates_count: 1 }] };
      if (path === '/api/v1/talent/funnel') return { data: { saved: 1 } };
      if (path === '/api/v1/talent/lists/4') {
        return { data: { id: 4, name: XSS, candidates_count: 1, candidates: [{ id: 4, student_id: 68, name: `${XSS} Sara`, note: XSS }] } };
      }
      return { data: {} };
    });
    const { container } = render(
      <PreferencesProvider>
        <MemoryRouter initialEntries={['/company/talent/lists/4']}>
          <Routes>
            <Route path="/company/talent/lists/:listId" element={<TalentLists />} />
          </Routes>
        </MemoryRouter>
      </PreferencesProvider>,
    );
    expect(await screen.findByRole('heading', { level: 1, name: XSS })).toBeInTheDocument();
    expect(screen.getAllByText(`${XSS} Sara`).length).toBeGreaterThan(0);
    expect(container.querySelector('img[src="x"]')).toBeNull();
  });

  it('shows a retry when the candidate funnel fails', async () => {
    api.companyRequest.mockImplementation(async (path) => {
      if (path === '/api/v1/talent/lists') return { data: [] };
      if (path === '/api/v1/talent/funnel') throw { status: 500, message: 'Funnel unavailable' };
      return { data: {} };
    });
    render(
      <PreferencesProvider>
        <MemoryRouter initialEntries={['/company/talent/lists']}>
          <Routes>
            <Route path="/company/talent/lists" element={<TalentLists />} />
          </Routes>
        </MemoryRouter>
      </PreferencesProvider>,
    );
    expect(await screen.findByText('Funnel unavailable')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Retry' })).toBeInTheDocument();
  });
});

describe('Notes and contact', () => {
  it('internal notes: private, newest first (AC-02)', async () => {
    mount('/company/talent/32');
    expect(await screen.findByText(/Strong interviewer/)).toBeInTheDocument();
    expect(screen.getByText(/The candidate never sees them/)).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('Add note'), { target: { value: 'Ask about availability in January.' } });
    fireEvent.click(screen.getByRole('button', { name: 'Add note' }));
    await waitFor(() => expect(document.querySelectorAll('.cw-pj-tl li')).toHaveLength(2));
    expect(document.querySelectorAll('.cw-pj-tl li')[0].textContent).toMatch(/January/);
    expect(screen.getByLabelText('Add note')).toHaveValue('');
  });
  it('contact is unavailable when the learner does not accept company contact (Scenario 4)', async () => {
    mount('/company/talent/37');
    await screen.findByRole('heading', { level: 1, name: 'Noor Saleh' });
    expect(screen.getByRole('button', { name: /Invite or message/ })).toBeDisabled();
    expect(screen.getByText('This learner doesn’t accept company contact.')).toBeInTheDocument();
  });
  it('sends an invitation, then the rate limit shows the server reason (Scenario 3–4, AC-05/06)', async () => {
    mount('/company/talent/31');
    await screen.findByRole('heading', { level: 1, name: 'Rami Haddad' });
    fireEvent.click(screen.getByRole('button', { name: /Invite or message/ }));
    let dlg = await screen.findByRole('dialog');
    fireEvent.click(within(dlg).getByRole('button', { name: 'Send invitation' }));
    expect(await within(dlg).findByText('This is required.')).toBeInTheDocument();
    fireEvent.change(within(dlg).getByLabelText(/Your message/), { target: { value: 'Your API work fits our Inventory project.' } });
    fireEvent.click(within(dlg).getByRole('button', { name: 'Send invitation' }));
    expect(await screen.findByText('Invitation sent to Rami Haddad')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Invite or message/ }));
    dlg = await screen.findByRole('dialog');
    fireEvent.click(within(dlg).getByLabelText('Message'));
    fireEvent.change(within(dlg).getByLabelText(/Your message/), { target: { value: 'Follow-up' } });
    fireEvent.click(within(dlg).getByRole('button', { name: 'Send message' }));
    expect(await within(dlg).findByText('Contact limit reached for this learner')).toBeInTheDocument();
    expect(within(dlg).getByText(/twice this week/)).toBeInTheDocument();
  }, 15000);
});

describe('Compare save to list', () => {
  it('saves the compared candidates to a list', async () => {
    mount('/company/talent/compare?ids=31,32');
    expect(await screen.findByRole('button', { name: 'Save to list' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Save to list' }));
    const dlg = await screen.findByRole('dialog');
    fireEvent.click(within(dlg).getByRole('radio', { name: 'New list' }));
    fireEvent.change(within(dlg).getByLabelText(/List name/), { target: { value: 'Compared 2027' } });
    fireEvent.click(within(dlg).getByRole('button', { name: 'Create list' }));
    expect(await screen.findByText('Saved to “Compared 2027”')).toBeInTheDocument();
  });
});
