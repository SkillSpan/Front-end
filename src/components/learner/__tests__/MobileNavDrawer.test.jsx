import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';

/*
 * The phone navigation drawer. CSS decides when it is a drawer (jsdom applies
 * none), so these pin the behaviour: open, the three ways to close, and that
 * focus and page scroll are handed back.
 */
vi.mock('../../../api', () => ({
  getLearnerMessages: vi.fn().mockResolvedValue({ data: [] }),
  unwrapApiData: (payload) => payload?.data ?? payload,
  markAllNotificationsRead: vi.fn(),
  markNotificationRead: vi.fn(),
  logoutUser: vi.fn(),
  logoutAllDevices: vi.fn(),
}));

import { PreferencesProvider } from '../../../preferences/PreferencesContext';
import AppLayout from '../../dashboard/AppLayout.jsx';

function setup() {
  const onNavigate = vi.fn();
  const { container } = render(
    <MemoryRouter>
      <PreferencesProvider>
        <AppLayout active="dashboard" user={{ id: 1, name: 'Test' }} onNavigate={onNavigate}>
          <p>page</p>
        </AppLayout>
      </PreferencesProvider>
    </MemoryRouter>,
  );
  const menuButton = screen.getByRole('button', { name: 'Open menu' });
  const main = container.querySelector('.app-main');
  fireEvent.click(menuButton);
  return { container, onNavigate, menuButton, main };
}

function expectClosed({ menuButton, main }) {
  expect(menuButton).toHaveAttribute('aria-expanded', 'false');
  expect(main).not.toHaveAttribute('inert');
  expect(document.documentElement.style.overflow).toBe('');
  expect(menuButton).toHaveFocus();
}

describe('phone navigation drawer', () => {
  it('opens with focus inside and the page behind it inert', () => {
    const { menuButton, main } = setup();
    expect(menuButton).toHaveAttribute('aria-expanded', 'true');
    expect(main).toHaveAttribute('inert');
    expect(document.documentElement.style.overflow).toBe('hidden');
    expect(screen.getByRole('button', { name: 'Close menu' })).toHaveFocus();
  });

  it('closes on the close button, Escape and the backdrop', () => {
    const view = setup();
    fireEvent.click(screen.getByRole('button', { name: 'Close menu' }));
    expectClosed(view);

    fireEvent.click(view.menuButton);
    fireEvent.keyDown(document, { key: 'Escape' });
    expectClosed(view);

    fireEvent.click(view.menuButton);
    fireEvent.click(view.container.querySelector('.app-nav-backdrop'));
    expectClosed(view);
  });

  it('closes when a page is chosen', () => {
    const view = setup();
    fireEvent.click(screen.getByRole('button', { name: 'Projects' }));
    expect(view.onNavigate).toHaveBeenCalledWith('projects');
    expectClosed(view);
  });
});
