import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';

// US-REL-05 / TC-01: the first steps of learner registration. The API is mocked.
// What matters here: validation errors keep what the user typed, an email that is
// already registered stops the wizard on step 1 with the server's message, and a
// good step 1 moves to step 2 on its own URL.

vi.mock('../../../api', async (importOriginal) => ({
  ...(await importOriginal()),
  checkEmail: vi.fn(),
}));

import * as api from '../../../api';
import { AuthProvider } from '../AuthContext';
import RegisterWizard from '../RegisterWizard';

function mount(path = '/register/account') {
  return render(
    <AuthProvider>
      <MemoryRouter initialEntries={[path]}>
        {/* App.jsx mounts the wizard under a wildcard route; its own routes are relative to it. */}
        <Routes>
          <Route path="/register/*" element={<RegisterWizard />} />
        </Routes>
      </MemoryRouter>
    </AuthProvider>,
  );
}

function fill({ fullName = 'Sami Haddad', email = 'sami@example.com', password = 'Secret123!', confirmPassword = 'Secret123!' } = {}) {
  fireEvent.change(screen.getByLabelText('Full Name', { exact: false }), { target: { name: 'fullName', value: fullName } });
  fireEvent.change(screen.getByLabelText('Email Address', { exact: false }), { target: { name: 'email', value: email } });
  fireEvent.change(document.getElementById('password'), { target: { name: 'password', value: password } });
  fireEvent.change(document.getElementById('confirmPassword'), { target: { name: 'confirmPassword', value: confirmPassword } });
}

const submit = () => fireEvent.submit(document.querySelector('form'));

beforeEach(() => {
  vi.clearAllMocks();
  document.cookie.split(';').forEach((c) => {
    const name = c.split('=')[0].trim();
    if (name) document.cookie = `${name}=; Max-Age=0; Path=/`;
  });
  api.checkEmail.mockResolvedValue({ exists: false });
});

describe('registration step 1', () => {
  it('shows every missing field and sends nothing to the server', async () => {
    mount();
    submit();
    expect(await screen.findByText('Full Name is required.')).toBeInTheDocument();
    expect(screen.getByText('Email Address is required.')).toBeInTheDocument();
    expect(screen.getByText('Password is required.')).toBeInTheDocument();
    expect(screen.getByText('Please confirm your password.')).toBeInTheDocument();
    expect(api.checkEmail).not.toHaveBeenCalled();
  });

  it('keeps what the user typed when the passwords do not match', async () => {
    mount();
    fill({ confirmPassword: 'Different123!' });
    submit();
    expect(await screen.findByText('Passwords do not match.')).toBeInTheDocument();
    expect(screen.getByDisplayValue('Sami Haddad')).toBeInTheDocument();
    expect(screen.getByDisplayValue('sami@example.com')).toBeInTheDocument();
    expect(api.checkEmail).not.toHaveBeenCalled();
  });

  it('rejects a short password and a malformed email', async () => {
    mount();
    fill({ email: 'not-an-email', password: 'short', confirmPassword: 'short' });
    submit();
    expect(await screen.findByText('Please enter a valid email address.')).toBeInTheDocument();
    expect(screen.getByText('Password must be at least 8 characters.')).toBeInTheDocument();
  });

  it('stops on step 1 with the server message when the email is already registered', async () => {
    api.checkEmail.mockResolvedValue({ exists: true, message: 'This email is already registered.' });
    mount();
    fill();
    submit();
    expect(await screen.findByText('This email is already registered.')).toBeInTheDocument();
    expect(screen.queryByText('Where are you right now?')).toBeNull();
    expect(screen.getByDisplayValue('sami@example.com')).toBeInTheDocument();
  });

  it('moves to step 2 when the details are valid, even if the email check cannot be completed', async () => {
    api.checkEmail.mockRejectedValue({ status: 0, message: 'Unable to reach the server.' });
    mount();
    fill({ email: '  sami@example.com  ' });
    submit();
    expect(await screen.findByText('Where are you right now?')).toBeInTheDocument();
    await waitFor(() => expect(api.checkEmail).toHaveBeenCalledWith('sami@example.com'));
  });
});

describe('the wizard URLs', () => {
  it('sends an unknown step back to step 1', async () => {
    mount('/register/nonsense');
    expect(await screen.findByText("Let's Start With the basics")).toBeInTheDocument();
  });

  it('opens step 2 directly on its own URL', async () => {
    mount('/register/status');
    expect(await screen.findByText('Where are you right now?')).toBeInTheDocument();
  });
});
