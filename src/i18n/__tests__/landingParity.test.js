import { describe, expect, it } from 'vitest';
import * as en from '../../landing/content/en';
import * as ar from '../../landing/content/ar';

const paths = (node, at = '') =>
  node && typeof node === 'object'
    ? Object.entries(node).flatMap(([key, value]) => paths(value, `${at}.${key}`))
    : [at];

describe('landing content', () => {
  it('has the same entries in English and Arabic', () => {
    const english = paths(Object.values(en)[0]);
    expect(english.length).toBeGreaterThan(10);
    expect(paths(Object.values(ar)[0]).sort()).toEqual(english.sort());
  });
});
