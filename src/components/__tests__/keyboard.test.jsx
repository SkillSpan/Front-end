import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { useState } from 'react';
import { clickableProps } from '../../utils/a11y';
import { useFocusTrap } from '../common/useFocusTrap';

function Card({ onActivate }) {
  return <div {...clickableProps(onActivate, 'checkbox')} aria-checked="false">Accept terms</div>;
}

describe('clickableProps', () => {
  it('is focusable and has the role it was given', () => {
    render(<Card onActivate={() => {}} />);
    const card = screen.getByRole('checkbox', { name: 'Accept terms' });
    expect(card).toHaveAttribute('tabindex', '0');
  });

  it('activates on click, Enter, and Space but not other keys', () => {
    const onActivate = vi.fn();
    render(<Card onActivate={onActivate} />);
    const card = screen.getByRole('checkbox');
    fireEvent.click(card);
    fireEvent.keyDown(card, { key: 'Enter' });
    fireEvent.keyDown(card, { key: ' ' });
    fireEvent.keyDown(card, { key: 'a' });
    expect(onActivate).toHaveBeenCalledTimes(3);
  });

  it('ignores keys pressed on a control nested inside the card', () => {
    const onActivate = vi.fn();
    render(
      <div {...clickableProps(onActivate)}>
        <button type="button">Inner</button>
      </div>,
    );
    fireEvent.keyDown(screen.getByText('Inner'), { key: 'Enter' });
    expect(onActivate).not.toHaveBeenCalled();
  });
});

function Host() {
  const [open, setOpen] = useState(false);
  const ref = useFocusTrap(open, () => setOpen(false));
  return (
    <div>
      <button type="button" onClick={() => setOpen(true)}>Open</button>
      {open && (
        <div ref={ref} role="dialog" aria-modal="true" aria-label="Demo" tabIndex={-1}>
          <button type="button">First</button>
          <button type="button">Last</button>
        </div>
      )}
    </div>
  );
}

describe('useFocusTrap', () => {
  it('moves focus in, wraps Tab, and returns focus on Escape', () => {
    render(<Host />);
    const opener = screen.getByRole('button', { name: 'Open' });
    opener.focus();
    fireEvent.click(opener);

    const first = screen.getByRole('button', { name: 'First' });
    const last = screen.getByRole('button', { name: 'Last' });
    expect(first).toHaveFocus();

    last.focus();
    fireEvent.keyDown(document, { key: 'Tab' });
    expect(first).toHaveFocus();

    fireEvent.keyDown(document, { key: 'Tab', shiftKey: true });
    expect(last).toHaveFocus();

    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(opener).toHaveFocus();
  });
});
