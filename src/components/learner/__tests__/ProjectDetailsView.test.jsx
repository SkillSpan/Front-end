import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';

// US-REL-05 / TC-10: the learner's apply flow. The API is mocked, so these tests
// pin what the screens do with each answer: a server refusal (such as a duplicate
// application) must show the server's message and must NOT look like success.

vi.mock('../../../api', () => ({
  getProject: vi.fn(),
  getRecommendations: vi.fn(),
  applyToProject: vi.fn(),
  withdrawApplication: vi.fn(),
  companyRequest: vi.fn(),
  unwrapApiData: (res) => res?.data?.data ?? res?.data ?? res,
}));

import * as api from '../../../api';
import { PreferencesProvider } from '../../../preferences/PreferencesContext';
import ProjectDetailsView from '../ProjectDetailsView';

// The apply form's <label> elements are not linked to their fields (no htmlFor),
// so the fields are found by placeholder here. See US-REL-03 gap 5 / Phase B.
const PROJECT = {
  data: {
    id: 12,
    title: 'Inventory dashboard',
    description: 'Build a small dashboard.',
    estimated_hours: 40,
    duration_days: 28,
    required_skills: [{ skill_name: 'React', minimum_required_level: 2, current_level: 3 }],
    eligibility: { eligible: true, reasons: [] },
  },
};

function mount() {
  return render(
    <PreferencesProvider>
      <ProjectDetailsView projectId={12} onBack={vi.fn()} />
    </PreferencesProvider>,
  );
}

async function reachConfirmScreen() {
  fireEvent.click(await screen.findByRole('button', { name: /Apply to Project/ }));
  fireEvent.change(screen.getByPlaceholderText(/Describe what attracts you/), { target: { value: 'I want to learn dashboards and ship a real result. '.repeat(2) } });
  fireEvent.change(screen.getByRole('combobox'), { target: { value: '8' } });
  fireEvent.click(screen.getByRole('checkbox'));
  fireEvent.click(screen.getByRole('button', { name: /Review Application/ }));
  await screen.findByText('Review your application');
}

beforeEach(() => {
  vi.clearAllMocks();
  window.localStorage.clear();
  api.getProject.mockResolvedValue(PROJECT);
  api.getRecommendations.mockResolvedValue({ data: [] });
});

describe('loading the project', () => {
  it('shows the project once the server returns it', async () => {
    mount();
    expect((await screen.findAllByText('Inventory dashboard')).length).toBeGreaterThan(0);
  });

  it('shows the server message when the project cannot be loaded', async () => {
    api.getProject.mockRejectedValue({ status: 404, message: 'Project not found.' });
    mount();
    expect(await screen.findByRole('alert')).toHaveTextContent('Project not found.');
    expect(screen.queryByRole('button', { name: /Apply to Project/ })).toBeNull();
  });
});

describe('recommendation actions', () => {
  const ROW = { id: 31, project_id: 12, algorithm_version: 'recommendation-engine-v1' };

  it('saves through /events, and a retry is the same event', async () => {
    api.getRecommendations.mockResolvedValue({ data: [ROW] });
    api.companyRequest.mockRejectedValueOnce({ status: 0, message: 'Network error' }).mockResolvedValueOnce({ data: { id: 1, status: 'saved' } });
    mount();
    await screen.findByRole('button', { name: 'Save' });
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Network error');
    expect(screen.queryByText(/Saved ·/)).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(await screen.findByText(/Saved ·/)).toBeInTheDocument();
    const [first, second] = api.companyRequest.mock.calls;
    expect(second).toEqual(first);
    expect(first[0]).toBe('/api/v1/recommendations/31/events');
    expect(first[1].body).toMatchObject({ event_type: 'save', version: 'recommendation-engine-v1' });
    expect(first[1].headers['Idempotency-Key']).toBe(first[1].body.idempotency_key);
  });

  it('hides through /events and Undo restores', async () => {
    api.getRecommendations.mockResolvedValue({ data: [ROW] });
    api.companyRequest.mockResolvedValue({ data: { status: 'hidden' } });
    mount();
    fireEvent.click(await screen.findByRole('button', { name: 'Hide' }));
    expect(screen.queryByRole('button', { name: 'Not relevant' })).toBeNull();
    fireEvent.click(await screen.findByRole('button', { name: 'Undo' }));
    expect(await screen.findByRole('button', { name: 'Hide' })).toBeInTheDocument();
    expect(api.companyRequest.mock.calls.map((call) => [call[0], call[1].body.event_type])).toEqual([
      ['/api/v1/recommendations/31/events', 'hide'],
      ['/api/v1/recommendations/31/events', 'restore'],
    ]);
  });

  it('sends nothing when the project has no recommendation record', async () => {
    mount();
    fireEvent.click(await screen.findByRole('button', { name: 'Save' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('No recommendation record exists');
    expect(api.companyRequest).not.toHaveBeenCalled();
  });
});

describe('apply form', () => {
  it('does not move on until the answer is long enough, the hours are chosen, and the box is ticked', async () => {
    mount();
    fireEvent.click(await screen.findByRole('button', { name: /Apply to Project/ }));
    fireEvent.click(screen.getByRole('button', { name: /Review Application/ }));
    expect(screen.queryByText('Review your application')).toBeNull();

    fireEvent.change(screen.getByPlaceholderText(/Describe what attracts you/), { target: { value: 'too short' } });
    fireEvent.change(screen.getByRole('combobox'), { target: { value: '8' } });
    fireEvent.click(screen.getByRole('checkbox'));
    fireEvent.click(screen.getByRole('button', { name: /Review Application/ }));
    expect(screen.queryByText('Review your application')).toBeNull();
  });
});

describe('submitting an application', () => {
  it('sends the answers once and shows the status screen on success', async () => {
    api.applyToProject.mockResolvedValue({ data: { id: 77, status: 'submitted' } });
    mount();
    await reachConfirmScreen();

    fireEvent.click(screen.getByRole('button', { name: 'Submit Application' }));
    await waitFor(() => expect(api.applyToProject).toHaveBeenCalledTimes(1));
    expect(api.applyToProject).toHaveBeenCalledWith(12, { application_data: expect.objectContaining({ availability: '8', motivation: expect.stringContaining('dashboards') }) });
    expect(await screen.findByText('Application submitted')).toBeInTheDocument();
  });

  it('shows the server message for a duplicate application and does not show success (TC-10)', async () => {
    api.applyToProject.mockRejectedValue({ status: 409, code: 'APPLICATION_ALREADY_EXISTS', message: 'You already applied to this project.' });
    mount();
    await reachConfirmScreen();

    fireEvent.click(screen.getByRole('button', { name: 'Submit Application' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('You already applied to this project.');
    expect(screen.queryByText('Application submitted')).toBeNull();
    // Still on the confirm screen, and the button works again for a retry.
    expect(screen.getByRole('button', { name: 'Submit Application' })).not.toBeDisabled();
    expect(api.applyToProject).toHaveBeenCalledTimes(1);
  });

  it('falls back to a clear message when the error has no text', async () => {
    api.applyToProject.mockRejectedValue({});
    mount();
    await reachConfirmScreen();
    fireEvent.click(screen.getByRole('button', { name: 'Submit Application' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Unable to submit the request to the server.');
  });
});

describe('withdrawing', () => {
  async function submitted() {
    api.applyToProject.mockResolvedValue({ data: { id: 77, status: 'submitted' } });
    mount();
    await reachConfirmScreen();
    fireEvent.click(screen.getByRole('button', { name: 'Submit Application' }));
    await screen.findByText('Application submitted');
  }

  it('withdraws the application the server created', async () => {
    api.withdrawApplication.mockResolvedValue({ data: {} });
    await submitted();
    fireEvent.click(screen.getByRole('button', { name: 'Withdraw' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Confirm Withdrawal' }));
    await waitFor(() => expect(api.withdrawApplication).toHaveBeenCalledWith(77));
  });

  it('shows the server message and stays on the confirmation when withdrawing fails', async () => {
    api.withdrawApplication.mockRejectedValue({ status: 422, message: 'This application can no longer be withdrawn.' });
    await submitted();
    fireEvent.click(screen.getByRole('button', { name: 'Withdraw' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Confirm Withdrawal' }));
    expect(await screen.findByText('This application can no longer be withdrawn.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Confirm Withdrawal' })).not.toBeDisabled();
  });
});

describe('nothing on the screens is invented', () => {
  it('reviews the learner\'s own answers and sends all of them', async () => {
    api.applyToProject.mockResolvedValue({ data: { id: 77, status: 'submitted' } });
    mount();
    fireEvent.click(await screen.findByRole('button', { name: /Apply to Project/ }));
    const motivation = 'My own reason for joining this dashboard project, in my words.';
    fireEvent.change(screen.getByPlaceholderText(/Describe what attracts you/), { target: { value: motivation } });
    fireEvent.change(screen.getByPlaceholderText(/Link to GitHub/), { target: { value: 'github.com/me/charts' } });
    fireEvent.change(screen.getByRole('combobox'), { target: { value: '12' } });
    fireEvent.click(screen.getByRole('checkbox'));
    fireEvent.click(screen.getByRole('button', { name: /Review Application/ }));

    expect(await screen.findByText(new RegExp(motivation))).toBeInTheDocument();
    expect(screen.getByText('12 h / week')).toBeInTheDocument();
    expect(screen.getByText('github.com/me/charts')).toBeInTheDocument();
    expect(screen.queryByText(/Capacity available|checks passed/)).toBeNull();

    // Editing keeps what was typed.
    fireEvent.click(screen.getByRole('button', { name: 'Edit application' }));
    expect(screen.getByPlaceholderText(/Describe what attracts you/)).toHaveValue(motivation);
    fireEvent.click(screen.getByRole('button', { name: /Review Application/ }));
    fireEvent.click(await screen.findByRole('button', { name: 'Submit Application' }));
    await waitFor(() => expect(api.applyToProject).toHaveBeenCalledWith(12, {
      application_data: { motivation, availability: '12', experience: 'github.com/me/charts' },
    }));
  });

  it('claims no eligibility or match the server did not send', async () => {
    api.getProject.mockResolvedValue({ data: { ...PROJECT.data, eligibility: undefined } });
    mount();
    await screen.findByRole('button', { name: /Apply to Project/ });
    expect(screen.queryByText('You are eligible for this project')).toBeNull();
    expect(screen.queryByText('% match')).toBeNull();
    expect(screen.queryByText(/align strongly|Readiness impact|Save for Later/)).toBeNull();
  });
});
