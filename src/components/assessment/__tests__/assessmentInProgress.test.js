import { beforeEach, describe, expect, it } from 'vitest';
import {
  claimAssessmentData, clearAssessmentData, hasAssessmentInProgress, saveAnswers, saveAssessmentId, saveSubmissionResult,
} from '../assessmentStorage';
import { NAV_ROUTES } from '../../../navRoutes';

describe('resuming the baseline assessment', () => {
  beforeEach(() => sessionStorage.clear());

  it('is in progress only with an attempt, some answers and no result', () => {
    expect(hasAssessmentInProgress()).toBe(false);
    saveAssessmentId(7);
    expect(hasAssessmentInProgress()).toBe(false);
    saveAnswers({ 1: 'WHERE' });
    expect(hasAssessmentInProgress()).toBe(true);
    saveSubmissionResult({ id: 7 });
    expect(hasAssessmentInProgress()).toBe(false);
  });
});

describe('assessment data and accounts', () => {
  beforeEach(() => sessionStorage.clear());

  const start = () => {
    saveAssessmentId(7);
    saveAnswers({ 1: 'WHERE' });
  };

  it('is dropped on logout', () => {
    start();
    clearAssessmentData();
    expect(hasAssessmentInProgress()).toBe(false);
  });

  it('stays for the same account and is dropped for another one', () => {
    claimAssessmentData(1);
    start();
    claimAssessmentData(1);
    expect(hasAssessmentInProgress()).toBe(true);
    claimAssessmentData(2);
    expect(hasAssessmentInProgress()).toBe(false);
  });
});

describe('assessment navigation', () => {
  it('opens the assessment itself, not the skill matrix', () => {
    expect(NAV_ROUTES['skill-assessment']).toBe('/register/assessment');
  });
});
