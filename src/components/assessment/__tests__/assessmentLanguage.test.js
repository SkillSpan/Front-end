import { describe, expect, it } from 'vitest';
import { buildQuestionBank } from '../assessmentQuestions';

const raw = {
  id: 1,
  questions: [
    { item_id: 5, question_text: 'How often?', question_text_ar: 'كم مرة؟', options: ['Daily', 'Weekly'] },
  ],
};

describe('assessment languages', () => {
  it('keeps the graded values original and only adds an Arabic prompt', () => {
    const [question] = buildQuestionBank(raw).questions;
    expect(question.prompt).toBe('How often?');
    expect(question.promptAr).toBe('كم مرة؟');
    expect(question.options).toEqual(['Daily', 'Weekly']);
  });
});
