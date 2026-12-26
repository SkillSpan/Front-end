import { describe, it, expect } from 'vitest';
import { meterProps } from '../a11y';
import { uiText } from '../../i18n/useUiText';

describe('meterProps', () => {
  it('exposes a value, range, and name', () => {
    expect(meterProps(72, 'Readiness')).toEqual({
      role: 'progressbar',
      'aria-valuemin': 0,
      'aria-valuemax': 100,
      'aria-valuenow': 72,
      'aria-label': 'Readiness',
    });
  });

  it('clamps out-of-range and non-numeric values', () => {
    expect(meterProps(150, 'x')['aria-valuenow']).toBe(100);
    expect(meterProps(-4, 'x')['aria-valuenow']).toBe(0);
    expect(meterProps(undefined, 'x')['aria-valuenow']).toBe(0);
  });

  it('adds spoken text and a custom max when given', () => {
    const p = meterProps(3, 'Level', { max: 5, text: 'Level 3 of 5' });
    expect(p['aria-valuemax']).toBe(5);
    expect(p['aria-valuetext']).toBe('Level 3 of 5');
  });
});

describe('score labels in Arabic', () => {
  it('translate and fill their values', () => {
    expect(uiText('ar', 'Readiness score: {value} out of 100', { value: 72 })).toBe('درجة الجاهزية: 72 من 100');
    expect(uiText('ar', 'Match score {score} out of 100', { score: 80 })).toContain('80');
  });
});
