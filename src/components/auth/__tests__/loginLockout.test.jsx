import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';

// US-REL-01 AC-02: a 429 on login shows a lockout state, honours Retry-After
// when present, and never retries the login by itself.

vi.mock('../../../api', () => ({
  loginUser: vi.fn(),
  loginOrganization: vi.fn(),
  loginWithGoogle: vi.fn(),
  saveSession: vi.fn((session) => (session?.user ? { id: session.user.id, organizations: [] } : null)),
}));
vi.mock('../useGoogleSignIn', () => ({
  useGoogleSignIn: () => ({ wrapRef: { current: null }, overlayRef: { current: null }, error: '', setError: () => {} }),
}));

import * as api from '../../../api';
import Login from '../Login';
import CompanyLogin from '../../company/CompanyLogin';
import { formatWait } from '../useLoginLockout';

const LOCK_MESSAGE = 'Too many sign-in attempts. Please wait before you try again.';

function fill(container) {
  fireEvent.change(container.querySelector('input[name="email"]'), { target: { name: 'email', value: 'rep@example.com' } });
  fireEvent.change(container.querySelector('input[name="password"]'), { target: { name: 'password', value: 'wrong-password' } });
}

async function submit(container) {
  await act(async () => {
    fireEvent.submit(container.querySelector('form'));
  });
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
  document.documentElement.removeAttribute('lang');
});

describe('formatWait', () => {
  it('formats seconds as m:ss', () => {
    expect(formatWait(299)).toBe('4:59');
    expect(formatWait(5)).toBe('0:05');
    expect(formatWait(0)).toBe('0:00');
  });
});

describe('Company login lockout', () => {
  it('locks submit for Retry-After seconds, then frees it, with no automatic retry', async () => {
    api.loginOrganization.mockRejectedValue({ status: 429, retryAfter: 3, message: 'Too many login attempts.', errors: {} });
    const { container } = render(<CompanyLogin onLoginSuccess={vi.fn()} />);
    fill(container);
    await submit(container);

    expect(screen.getByRole('alert').textContent).toBe(LOCK_MESSAGE);
    const button = screen.getByRole('button', { name: 'Try again in 0:03' });
    expect(button.disabled).toBe(true);

    // Submitting while locked sends nothing.
    await submit(container);
    expect(api.loginOrganization).toHaveBeenCalledTimes(1);

    act(() => { vi.advanceTimersByTime(3500); });
    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen.getByRole('button', { name: 'Log in' }).disabled).toBe(false);
    expect(api.loginOrganization).toHaveBeenCalledTimes(1);
  });

  it('without Retry-After shows the message only and keeps submit enabled', async () => {
    api.loginOrganization.mockRejectedValue({ status: 429, message: 'Too many login attempts.', errors: {} });
    const { container } = render(<CompanyLogin onLoginSuccess={vi.fn()} />);
    fill(container);
    await submit(container);

    expect(screen.getByRole('alert').textContent).toBe(LOCK_MESSAGE);
    expect(screen.getByRole('button', { name: 'Log in' }).disabled).toBe(false);

    // Editing the form clears a notice that has no timer.
    fireEvent.change(container.querySelector('input[name="email"]'), { target: { name: 'email', value: 'other@example.com' } });
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('keeps the usual message for other errors', async () => {
    api.loginOrganization.mockRejectedValue({ status: 401, message: 'Invalid credentials.', errors: {} });
    const { container } = render(<CompanyLogin onLoginSuccess={vi.fn()} />);
    fill(container);
    await submit(container);
    expect(screen.getByText('Invalid credentials.')).toBeTruthy();
    expect(screen.queryByRole('alert')).toBeNull();
  });
});

describe('Learner login lockout', () => {
  it('shows the countdown on the submit button and the message in the page language', async () => {
    document.documentElement.setAttribute('lang', 'ar');
    api.loginUser.mockRejectedValue({ status: 429, retryAfter: 65, message: 'Too many login attempts.', errors: {} });
    const { container } = render(<Login onLoginSuccess={vi.fn()} />);
    fill(container);
    await submit(container);

    expect(screen.getByRole('alert').textContent).toBe('محاولات تسجيل دخول كثيرة. انتظر قليلاً قبل أن تحاول مرة أخرى.');
    expect(screen.getByRole('button', { name: 'حاول مرة أخرى بعد 1:05' }).disabled).toBe(true);

    act(() => { vi.advanceTimersByTime(6000); });
    expect(screen.getByRole('button', { name: 'حاول مرة أخرى بعد 0:59' })).toBeTruthy();
  });

  it('hands the trimmed session copy to onLoginSuccess', async () => {
    api.loginUser.mockResolvedValue({ data: { user: { id: 9, name: 'Sami', google_id: 'g-1' }, organizations: [] } });
    const onLoginSuccess = vi.fn();
    const { container } = render(<Login onLoginSuccess={onLoginSuccess} />);
    fill(container);
    await submit(container);
    expect(onLoginSuccess).toHaveBeenCalledWith(expect.objectContaining({ user: { id: 9, organizations: [] }, organizations: [] }));
  });
});
