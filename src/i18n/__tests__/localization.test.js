import { afterEach, describe, expect, it, vi } from 'vitest';
import { localizedField } from '../localizedField';
import { skillText } from '../useUiText';
import { setCurrentLang } from '../currentLang';
import { siblingLocaleKey } from '../../cache/queryCache';
import { getCareerRoles, submitBaselineAssessment } from '../../api';

afterEach(() => {
  setCurrentLang('en');
  vi.unstubAllGlobals();
});

describe('localizedField', () => {
  it('uses the Arabic twin only in Arabic, and only when it has text', () => {
    const record = { name: 'Jordan', name_ar: 'الأردن' };
    expect(localizedField(record, 'name', 'ar')).toBe('الأردن');
    expect(localizedField(record, 'name', 'en')).toBe('Jordan');
    expect(localizedField({ name: 'Jordan', name_ar: '  ' }, 'name', 'ar')).toBe('Jordan');
    expect(localizedField(null, 'name', 'ar', '-')).toBe('-');
  });

  it('skips a blank API skill name instead of showing it', () => {
    expect(skillText('ar', 'Unknown Skill', { skillNameAr: ' ', name_ar: 'مهارة' })).toBe('مهارة');
    expect(skillText('ar', 'Unknown Skill', { name_ar: '' })).toBe('Unknown Skill');
  });
});

describe('request language', () => {
  const sentLanguage = async (call) => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, status: 200, json: async () => ({ data: [] }) });
    vi.stubGlobal('fetch', fetchMock);
    await call();
    return fetchMock.mock.calls[0][1].headers['Accept-Language'];
  };

  it('follows the UI language from the very first request after a switch', async () => {
    setCurrentLang('ar');
    expect(await sentLanguage(() => getCareerRoles({ page: 7 }))).toBe('ar');
  });

  it('always asks for the original assessment values, which are graded as sent', async () => {
    setCurrentLang('ar');
    const responses = [{ question_id: 1, answer: 'Weekly' }];
    expect(await sentLanguage(() => submitBaselineAssessment(5, responses))).toBe('en');
    expect(JSON.parse(fetch.mock.calls[0][1].body)).toEqual({ responses });
  });

  it('pairs a cache key with its other-language one', () => {
    expect(siblingLocaleKey('GET /api/v1/projects |lang=en')).toBe('GET /api/v1/projects |lang=ar');
    expect(siblingLocaleKey('GET /api/v1/projects')).toBeNull();
  });
});
