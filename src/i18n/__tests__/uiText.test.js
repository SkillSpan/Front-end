import { describe, it, expect } from 'vitest';
import { uiText } from '../useUiText';
import { MESSAGES } from '../messages';
import { SPRINT4_MESSAGES } from '../../components/company/sprint4Messages';
import { PROJECTS_ROWS } from '../projectsMessages';

describe('uiText', () => {
  it('translates a phrase that lives only in the projects table', () => {
    expect(uiText('ar', 'Project details')).not.toBe('Project details');
    expect(uiText('ar', 'No roadmap yet')).not.toBe('No roadmap yet');
  });

  it('keeps a trailing arrow row as written and mirrors it', () => {
    expect(uiText('ar', 'View Roadmap →')).toBe('اعرض خارطة الطريق ←');
  });

  it('returns English text in English and unknown text unchanged', () => {
    expect(uiText('en', 'Project details')).toBe('Project details');
    expect(uiText('ar', 'Some API title')).toBe('Some API title');
  });

  it('fills {name} placeholders in Arabic', () => {
    expect(uiText('ar', 'Hello {name}', { name: 'Sara' })).toContain('Sara');
  });

  it('has an Arabic value for every projects row', () => {
    const empty = PROJECTS_ROWS.filter(([, , ar]) => !ar).map(([id]) => id);
    expect(empty).toEqual([]);
  });
});

describe('translation key parity', () => {
  it('messages: every English key has an Arabic key and the reverse', () => {
    const en = Object.keys(MESSAGES.en);
    const ar = Object.keys(MESSAGES.ar);
    expect(en.filter((k) => !(k in MESSAGES.ar))).toEqual([]);
    expect(ar.filter((k) => !(k in MESSAGES.en))).toEqual([]);
  });

  it('company sprint 4 messages: both languages have the same keys', () => {
    const en = Object.keys(SPRINT4_MESSAGES.en);
    expect(en.filter((k) => !(k in SPRINT4_MESSAGES.ar))).toEqual([]);
    expect(Object.keys(SPRINT4_MESSAGES.ar).filter((k) => !(k in SPRINT4_MESSAGES.en))).toEqual([]);
  });
});
