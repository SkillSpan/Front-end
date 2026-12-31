import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';

vi.mock('../../../api', () => ({
  getLearnerMessages: vi.fn().mockResolvedValue({ data: [] }),
  markAllNotificationsRead: vi.fn(),
  markNotificationRead: vi.fn(),
  logoutUser: vi.fn(),
  logoutAllDevices: vi.fn(),
  unwrapApiData: (res) => res?.data?.data ?? res?.data ?? res,
}));

import { PreferencesProvider } from '../../../preferences/PreferencesContext';
import AppLayout from '../../dashboard/AppLayout';
import CompanyTopbar from '../../company/workspace/CompanyTopbar';

beforeEach(() => window.localStorage.clear());

describe('header language switch', () => {
  it('switches the whole page to Arabic and back', () => {
    render(
      <PreferencesProvider>
        <MemoryRouter>
          <AppLayout active="dashboard" user={{ name: 'Sam Learner' }}>content</AppLayout>
        </MemoryRouter>
      </PreferencesProvider>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'العربية' }));
    expect(document.documentElement.dir).toBe('rtl');
    fireEvent.click(screen.getByRole('button', { name: 'English' }));
    expect(document.documentElement.dir).toBe('ltr');
  });
});

describe('company header language switch', () => {
  it('switches to Arabic and back', () => {
    render(
      <PreferencesProvider>
        <MemoryRouter>
          <CompanyTopbar orgName="Acme" pageTitle="Settings" displayName="Sam Rep" />
        </MemoryRouter>
      </PreferencesProvider>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'العربية' }));
    expect(document.documentElement.dir).toBe('rtl');
    fireEvent.click(screen.getByRole('button', { name: 'English' }));
    expect(document.documentElement.dir).toBe('ltr');
  });
});
