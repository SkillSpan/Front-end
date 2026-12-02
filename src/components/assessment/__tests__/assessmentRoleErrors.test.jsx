import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import Intro from '../SkillAssessmentIntro';

describe('assessment profile selection', () => {
  it('sends learners without a saved role back to their profile', () => {
    const onEditProfile = vi.fn();
    render(<Intro onEditProfile={onEditProfile} onStart={vi.fn()} />);
    expect(screen.queryByLabelText('Specialization')).toBeNull();
    expect(screen.queryByLabelText('Career role')).toBeNull();
    expect(screen.getByRole('button', { name: 'Start Assessment' }).disabled).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: 'Complete your profile' }));
    expect(onEditProfile).toHaveBeenCalledOnce();
  });
  it('starts from a role saved in the profile', () => {
    const onStart = vi.fn();
    render(<Intro profileReady onStart={onStart} />);
    const start = screen.getByRole('button', { name: 'Start Assessment' });
    expect(start.disabled).toBe(false);
    fireEvent.click(start);
    expect(onStart).toHaveBeenCalledOnce();
  });
});
