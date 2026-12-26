import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';

// US-REL-05: RequireAuth and RequireCompanyAuth decide where a visitor lands.
// They are UX gates only (US-REL-01 §2.2): the backend denial is what protects
// data. These tests keep a regression in them from sending people to the wrong
// screen. The screens behind the routes are stubs, so only the redirect is tested.

vi.mock('../landing/LandingPage', () => ({ default: () => <div>LANDING</div> }));
vi.mock('../components/auth/Login', () => ({ default: () => <div>LEARNER LOGIN</div> }));
vi.mock('../components/company/CompanyLogin', () => ({ default: () => <div>COMPANY LOGIN</div> }));
vi.mock('../components/dashboard/Dashboard', () => ({ default: () => <div>LEARNER DASHBOARD</div> }));
vi.mock('../components/company/CompanyLayout', () => ({ default: ({ children }) => <div>COMPANY SHELL{children}</div> }));
vi.mock('../components/company/CompanyDashboard', () => ({ default: () => <div>COMPANY DASHBOARD</div> }));

function clearCookies() {
  document.cookie.split(';').forEach((c) => {
    const name = c.split('=')[0].trim();
    if (name) document.cookie = `${name}=; Max-Age=0; Path=/`;
  });
}

async function openAt(path, session) {
  vi.resetModules();
  const { saveSession } = await import('../api');
  if (session) saveSession(session);
  const { default: App } = await import('../App');
  return render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  );
}

const LEARNER = { user: { id: 1, name: 'Sami' }, organizations: [] };
const COMPANY = { user: { id: 2, name: 'Rana' }, organizations: [{ id: 3, name: 'Acme', verification_status: 'verified' }] };

beforeEach(() => {
  // jsdom does not implement scrollTo; RouteScrollReset calls it on every navigation.
  window.scrollTo = vi.fn();
  clearCookies();
  window.sessionStorage.clear();
});

describe('RequireAuth', () => {
  it('sends a signed-out visitor from a learner route to /login', async () => {
    await openAt('/dashboard');
    expect(await screen.findByText('LEARNER LOGIN')).toBeInTheDocument();
    expect(screen.queryByText('LEARNER DASHBOARD')).toBeNull();
  });

  it('lets a signed-in learner in', async () => {
    await openAt('/dashboard', LEARNER);
    expect(await screen.findByText('LEARNER DASHBOARD')).toBeInTheDocument();
  });
});

describe('RequireCompanyAuth', () => {
  it('sends a signed-out visitor from a company route to /company/login', async () => {
    await openAt('/company/dashboard');
    expect(await screen.findByText('COMPANY LOGIN')).toBeInTheDocument();
    expect(screen.queryByText('COMPANY DASHBOARD')).toBeNull();
  });

  it('sends a learner (no organization) to the learner dashboard', async () => {
    await openAt('/company/dashboard', LEARNER);
    expect(await screen.findByText('LEARNER DASHBOARD')).toBeInTheDocument();
    expect(screen.queryByText('COMPANY DASHBOARD')).toBeNull();
  });

  it('lets a company account in', async () => {
    await openAt('/company/dashboard', COMPANY);
    expect(await screen.findByText('COMPANY DASHBOARD')).toBeInTheDocument();
  });
});

describe('the site root', () => {
  it('sends a signed-in company account to its own dashboard and a learner to theirs', async () => {
    const company = await openAt('/', COMPANY);
    expect(await screen.findByText('COMPANY DASHBOARD')).toBeInTheDocument();
    company.unmount();

    clearCookies();
    await openAt('/', LEARNER);
    expect(await screen.findByText('LEARNER DASHBOARD')).toBeInTheDocument();
  });

  it('shows the landing page to a signed-out visitor', async () => {
    await openAt('/');
    expect(await screen.findByText('LANDING')).toBeInTheDocument();
  });
});
