import { useEffect, useState } from 'react';
import { getCareerRoleById, getLatestReadiness, getProfile } from '../../api';

/**
 * Readiness score and role name for the sidebar card, for the learner's saved
 * career goal. `readinessScore` stays null until it is known (and when there is
 * no goal or no score), so the shell shows a dash instead of a false zero.
 */
export function useGoalReadiness() {
  const [state, setState] = useState({ readinessScore: null, roleLabel: '' });
  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const profile = await getProfile();
        const goalId = (profile?.data ?? profile)?.primary_career_role_id;
        if (goalId == null) return;
        const [result, role] = await Promise.allSettled([
          getLatestReadiness({ careerRoleId: goalId }),
          getCareerRoleById(goalId),
        ]);
        if (!alive) return;
        const readiness = result.status === 'fulfilled' ? (result.value?.data ?? result.value) : null;
        const careerRole = role.status === 'fulfilled' ? (role.value?.data ?? role.value) : null;
        setState({
          readinessScore: String(readiness?.career_role_id) === String(goalId) ? readiness?.score ?? null : null,
          roleLabel: careerRole?.title || '',
        });
      } catch {
        // The card is secondary: the page works without it.
      }
    })();
    return () => { alive = false; };
  }, []);
  return state;
}
