import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { SafeBoldText, SafeMarkdown } from '../safeContent';

describe('SafeBoldText', () => {
  it('keeps supported bold formatting', () => {
    render(<p><SafeBoldText text="Use **verified evidence** only" /></p>);
    expect(screen.getByText('verified evidence').tagName).toBe('STRONG');
  });

  it('renders HTML payloads as inert text', () => {
    const { container } = render(<p><SafeBoldText text={'<img src=x onerror="alert(1)"> **safe**'} /></p>);
    expect(container.querySelector('img')).toBeNull();
    expect(screen.getByText(/<img src=x/)).toBeInTheDocument();
  });
});

describe('SafeMarkdown', () => {
  it('formats headings, lists, tables and inline code', () => {
    const text = ['### Summary', '| Part | Weight |', '|------|:------:|', '| **Skills** | 65% |', '', '- one', '- two', '3. three', 'Run `npm test`'].join('\n');
    const { container } = render(<SafeMarkdown text={text} />);
    expect(screen.getByRole('heading', { name: 'Summary' })).toBeInTheDocument();
    expect(screen.getByRole('columnheader', { name: 'Weight' })).toBeInTheDocument();
    expect(screen.getByRole('cell', { name: 'Skills' }).querySelector('strong')).not.toBeNull();
    expect(container.querySelectorAll('ul > li')).toHaveLength(2);
    expect(container.querySelector('ol').getAttribute('start')).toBe('3');
    expect(container.querySelector('code').textContent).toBe('npm test');
    expect(container.textContent).not.toMatch(/###|\|/);
  });

  it('renders HTML payloads as inert text', () => {
    const { container } = render(<SafeMarkdown text={'| <img src=x> |\n|---|\n| <script>x</script> |'} />);
    expect(container.querySelector('img, script')).toBeNull();
    expect(screen.getByText('<script>x</script>')).toBeInTheDocument();
  });
});
