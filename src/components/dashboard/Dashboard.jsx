import { useEffect, useState } from 'react';
import AppLayout from './AppLayout';
import { useI18n } from '../../i18n/useI18n';
import { useProjectsText } from "../../i18n/useProjectsText";
import { peekCached } from '../../cache';
import {
  getLatestReadiness,
  getLatestIntelligence,
  getMyEvidence,
  getApplications,
  getSkillsMatrix,
  getCareerRoleById,
  getUnreadNotificationCount,
  getNotifications,
  unwrapApiData,
} from '../../api';
import { isLearnerEvidence } from '../evidence/lib/evidenceApi';
import { getTypedRecommendations } from '../learner/recommendationsApi';
import './Dashboard.css';
import { clickableProps, meterProps } from '../../utils/a11y';
import { useUiText } from '../../i18n/useUiText';
import { hasAssessmentInProgress } from '../assessment/assessmentStorage';

// Roadmap actions carry the phase as a number or as the phase key the
// backend uses ("foundations", "core_skills", …); either way the dashboard
// needs its 1-based position.
const PHASE_ORDER = ['foundations', 'core_skills', 'applied_practice', 'career_readiness'];
function phaseNumber(phase) {
  if (phase == null || phase === '') return null;
  const n = Number(phase);
  if (Number.isFinite(n) && n > 0) return n;
  const key = String(phase).trim().toLowerCase().replace(/[\s-]+/g, '_');
  const i = PHASE_ORDER.findIndex((name) => key === name || key.startsWith(name));
  return i >= 0 ? i + 1 : null;
}

// True when the dashboard's own answers are still in the cache, so a revisit
// can paint immediately instead of showing the loading banner again.
function hasCachedDashboard() {
  return Boolean(
    peekCached('/api/v1/readiness/latest') ||
      peekCached('/api/v1/intelligence/latest') ||
      peekCached('/api/v1/projects')
  );
}

function ReadinessRing({ value }) {
  const { L } = useUiText();
  const size = 130;
  const stroke = 10;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const filled = (Math.max(0, Math.min(100, value ?? 0)) / 100) * c;

  return (
    <div className="readiness-ring" role="img" aria-label={value == null ? L("Readiness score not available yet") : L("Readiness score: {value} out of 100", { value })}>
      <svg aria-hidden="true" focusable="false" width={size} height={size}>
        <circle cx={size / 2} cy={size / 2} r={r} stroke="rgba(255,255,255,0.08)" strokeWidth={stroke} fill="none" />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke="url(#ringGrad)"
          strokeWidth={stroke}
          fill="none"
          strokeDasharray={`${filled} ${c - filled}`}
          strokeLinecap="round"
        />
        <defs>
          <linearGradient id="ringGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#818cf8" />
            <stop offset="100%" stopColor="#38bdf8" />
          </linearGradient>
        </defs>
      </svg>
      <div className="readiness-ring-value" dir="ltr">
        <span className="num">{value ?? "—"}</span>
        {value != null && <span className="den">/ 100</span>}
      </div>
    </div>
  );
}

const StatIcon = {
  folder: (
    <svg aria-hidden="true" focusable="false" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7z" />
    </svg>
  ),
  star: (
    <svg aria-hidden="true" focusable="false" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M12 2l2.9 6.6 7.1.6-5.4 4.7 1.7 7-6.3-3.9L5.7 21l1.7-7L2 9.2l7.1-.6L12 2z" />
    </svg>
  ),
  map: (
    <svg aria-hidden="true" focusable="false" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M9 3 3 6v15l6-3 6 3 6-3V3l-6 3-6-3z" /><path d="M9 3v15M15 6v15" />
    </svg>
  ),
  file: (
    <svg aria-hidden="true" focusable="false" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M6 2h9l3 3v17H6z" /><path d="M9 9h6M9 13h6M9 17h4" />
    </svg>
  ),
  support: (
    <svg aria-hidden="true" focusable="false" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M21 12a8 8 0 1 1-3.2-6.4" /><circle cx="12" cy="12" r="3" />
      <path d="M12 3v3M12 18v3M3 12h3M18 12h3" />
    </svg>
  ),
};

export default function Dashboard({ user, onLogout, onNavigate }) {
  const { L } = useProjectsText();
  // A revisit should not show the loading banner: every call below now reads
  // from the cache first and only refreshes in the background.
  const [loading, setLoading] = useState(() => !hasCachedDashboard());
  const [loadError, setLoadError] = useState('');
  const [d, setD] = useState({
    readinessScore: null,
    roleLabel: '',
    activeProjects: 0,
        skillsAssessed: 0,
        roadmapPhase: '0%',
    roadmapPhaseAt: null,
    recordItems: 0,
    verifiedItems: 0,
    nextAction: {
      title: "Complete Baseline Assessment",
      description: "Take the assessment to evaluate your skills, generate your roadmap, and calculate readiness.",
      tags: ["Skill Evaluation", "Roadmap"],
      target: 'skill-assessment',
      buttonLabel: 'Start Assessment →',
    },
    skillGaps: [],
    recommendedProjects: [],
    notificationCount: 0,
    notifications: [],
  });

  const loadDashboardData = async () => {
    setLoading(!hasCachedDashboard());
    setLoadError('');

    const extractList = (payload) => {
      const val = unwrapApiData(payload);
      if (Array.isArray(val)) return val;
      if (Array.isArray(val?.data)) return val.data;
      if (Array.isArray(val?.items)) return val.items;
      return [];
    };

    try {
      const results = await Promise.allSettled([
        getLatestReadiness(),
        getLatestIntelligence(),
        getTypedRecommendations({ type: 'project', page: 1, perPage: 6 }),
        getMyEvidence(),
        getApplications({ page: 1, perPage: 100 }),
        getSkillsMatrix(),
        getUnreadNotificationCount(),
        getNotifications({ page: 1, perPage: 6 }),
      ]);

      const [
        readinessRes,
        intelRes,
        recsRes,
        evidenceRes,
        appsRes,
        skillsRes,
        unreadRes,
        notifsRes,
      ] = results;

      const readiness = readinessRes.status === 'fulfilled' ? unwrapApiData(readinessRes.value) : null;
      const intelligence = intelRes.status === 'fulfilled' ? unwrapApiData(intelRes.value) : null;
      const recs = recsRes.status === 'fulfilled' ? (recsRes.value?.items || []) : [];
      // Assessment results come back from the evidence endpoint too; only what
      // the learner submitted counts as a record item.
      const evidence = evidenceRes.status === 'fulfilled' ? extractList(evidenceRes.value).filter(isLearnerEvidence) : [];
      const apps = appsRes.status === 'fulfilled' ? extractList(appsRes.value) : [];
      const skillsMatrix = skillsRes.status === 'fulfilled' ? extractList(skillsRes.value) : [];
      const unreadVal = unreadRes.status === 'fulfilled' ? unwrapApiData(unreadRes.value) : null;
      const notifications = notifsRes.status === 'fulfilled' ? extractList(notifsRes.value) : [];

      // 1. Readiness Score & Career Role Title
      const rawScore = readiness?.score ?? intelligence?.readiness?.score ?? user?.readiness_score;
      const score = rawScore == null ? null : Math.max(0, Math.min(100, Math.round(Number(rawScore) || 0)));

      let roleTitle = readiness?.role_title || user?.career_role?.title || user?.career_role_title || '';
      const careerRoleId = readiness?.career_role_id ?? readiness?.careerRoleId ?? intelligence?.role_id;
      if (careerRoleId != null && careerRoleId !== '') {
        try {
          const roleData = unwrapApiData(await getCareerRoleById(careerRoleId));
          const resolved = roleData?.career_role ?? roleData?.role ?? roleData;
          if (resolved?.title) roleTitle = resolved.title;
        } catch {
          // Keep current roleTitle
        }
      }

      // 2. Active Projects / Applications
      const activeApps = apps.filter((item) => {
        if (item.is_active !== undefined) return Boolean(item.is_active);
        const status = String(item.status ?? '').toLowerCase();
        return !['completed', 'closed', 'withdrawn', 'rejected', 'cancelled'].includes(status);
      });
      const activeProjectsCount = activeApps.length;
      // 3. Skills Assessed
      const skillsAssessedCount = skillsMatrix.length > 0
        ? skillsMatrix.length
        : Number(readiness?.met_skills ?? 0);

      // 4. Evidence / Record Items
      const totalEvidence = evidence.length;
      const verifiedCount = evidence.filter((item) =>
        String(item.verification_status ?? item.status ?? '').toLowerCase() === 'verified'
      ).length;

      // 5. Intelligence / Roadmap / Next Best Action
      const roadmap = intelligence?.roadmap ?? null;
      const actions = Array.isArray(roadmap?.actions) ? roadmap.actions : [];
      const nextActionId = roadmap?.next_best_action_id;

      let nextActionItem = null;
      if (nextActionId) {
        nextActionItem = actions.find((a) => a.id === nextActionId);
      }
      if (!nextActionItem) {
        nextActionItem = actions.find((a) => a.status !== 'completed') || actions[0] || null;
      }

      let nextAction = {
        title: "Complete Baseline Assessment",
        description: "Take the assessment to evaluate your skills, generate your personalized roadmap, and calculate readiness.",
        tags: ["Skill Evaluation", "Roadmap"],
        target: 'skill-assessment',
        buttonLabel: 'Start Assessment →',
      };

      if (nextActionItem) {
        let target = 'career-journey';
        let buttonLabel = 'View Roadmap →';
        // RoadmapAction::TYPES: assessment | resource | practice |
        // simulated_project | real_project.
        const actType = String(nextActionItem.type ?? '').toLowerCase();
        if (actType === 'assessment') {
          target = 'skill-assessment';
          buttonLabel = 'Start Assessment →';
        } else if (actType === 'practice' || actType === 'simulated_project' || actType === 'real_project') {
          target = 'projects';
          buttonLabel = 'Explore Projects →';
        }

        let tags = [];
        if (Array.isArray(nextActionItem.completion_criteria) && nextActionItem.completion_criteria.length > 0) {
          tags = nextActionItem.completion_criteria.slice(0, 3);
        } else {
          if (nextActionItem.type) tags.push(nextActionItem.type.replace(/_/g, ' '));
          if (phaseNumber(nextActionItem.phase)) tags.push(['Phase {n}', { n: phaseNumber(nextActionItem.phase) }]);
          if (nextActionItem.estimated_hours) tags.push(['{n}h estimated', { n: nextActionItem.estimated_hours }]);
        }

        nextAction = {
          title: nextActionItem.title || "Next Milestone Action",
          description: nextActionItem.description || nextActionItem.objective || "Complete this task to advance your roadmap progress.",
          tags: tags.length > 0 ? tags : ["Skill Growth", "Roadmap Milestone"],
          target,
          buttonLabel,
        };
      }

      // Roadmap phase & progress
      let roadmapPhaseDisplay = '0%';
      let roadmapPhaseAt = null;
      if (actions.length > 0) {
        const completedActions = actions.filter((a) => a.status === 'completed').length;
        const pct = Math.round((completedActions / actions.length) * 100);
        const curPhase = phaseNumber(nextActionItem?.phase) || (completedActions > 0 ? phaseNumber(actions[Math.min(completedActions, actions.length - 1)]?.phase) : 1) || 1;
        const maxPhase = Math.max(...actions.map((a) => phaseNumber(a.phase) || 1), 4);
        roadmapPhaseDisplay = `${pct}%`;
        roadmapPhaseAt = { n: curPhase, m: maxPhase };
      }

      // 6. Skill Gaps (from Intelligence)
      const rawGaps = Array.isArray(intelligence?.skill_gaps) ? intelligence.skill_gaps : [];
      let mappedGaps = [];
      // The list includes skills already at or above the required level; those are not gaps.
      const openGaps = rawGaps.filter((gap) => Number(gap.current_level ?? 0) < Number(gap.required_level ?? 0));
      if (openGaps.length > 0) {
        mappedGaps = openGaps.slice(0, 4).map((gap) => {
          const cur = Number(gap.current_level ?? 0);
          const req = Number(gap.required_level ?? 0);
          const pct = gap.match_score !== null && gap.match_score !== undefined
            ? Math.min(100, Math.max(0, Math.round(Number(gap.match_score))))
            : req > 0 ? Math.min(100, Math.max(0, Math.round((cur / req) * 100))) : 0;
          return {
            name: gap.skill_name || gap.skill?.name || gap.name || L("Skill"),
            level: `${cur}/${req}`,
            pct,
            isCritical: Boolean(gap.is_critical),
          };
        });
      }

      // 7. Recommended Projects — typed project recommendations only. An empty
      // list stays empty; catalog projects are not shown as recommendations.
      let mappedProjects = [];
      if (recs.length > 0) {
        mappedProjects = recs
          .filter((r) => !r.accessRevoked && (r.title || r.projectId))
          .slice(0, 3)
          .map((r, i) => {
            const title = r.title || L("Project");
            const code = title.replace(/[^a-zA-Z]/g, '').slice(0, 2).toUpperCase() || 'PR';
            const colors = [
              'linear-gradient(135deg, rgb(59, 139, 255) 0%, rgb(124, 58, 237) 100%)',
              'linear-gradient(135deg, rgb(5, 150, 105) 0%, rgb(16, 185, 129) 100%)',
              'linear-gradient(135deg, rgb(245, 158, 11) 0%, rgb(234, 88, 12) 100%)',
            ];
            return {
              id: r.projectId ?? r.id,
              code,
              title,
              company: r.reason || '',
              duration: r.rank != null ? L("Rank {rank}", { rank: r.rank }) : '',
              match: r.score != null ? Math.round(Number(r.score) <= 1 ? Number(r.score) * 100 : Number(r.score)) : null,
              color: colors[i % colors.length],
            };
          });
      }

      // 8. Notifications
      const unreadCount = Number(unreadVal?.unread_count ?? unreadVal?.count ?? unreadVal ?? 0) || 0;

      setD({
        readinessScore: score,
        roleLabel: roleTitle,
        activeProjects: activeProjectsCount,
        skillsAssessed: skillsAssessedCount,
        roadmapPhase: roadmapPhaseDisplay,
        roadmapPhaseAt,
        recordItems: totalEvidence,
        verifiedItems: verifiedCount,
        nextAction,
        skillGaps: mappedGaps,
        recommendedProjects: mappedProjects,
        notificationCount: unreadCount,
        notifications,
      });
    } catch (err) {
      setLoadError(err?.message || L("Could not load dashboard data from server."));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboardData();
  }, []);

  const { t } = useI18n();

  const firstName = user?.name ? user.name.split(' ')[0] : (user?.full_name ? user.full_name.split(' ')[0] : L("there"));

  // A support reply that is still unread is the "someone is waiting for you"
  // signal. Computed here so the mark lives only on the dashboard, not the nav.
  const supportWaiting = d.notifications.some(
    (row) => !row.is_read && /^\/?support\/requests\/\d+/.test(String(row.link || '')),
  );

  const handleNavigate = (key) => {
    if (onNavigate) onNavigate(key);
  };

  return (
    <AppLayout
      active="dashboard"
      onNavigate={handleNavigate}
      user={user}
      onLogout={onLogout}
      readinessScore={d.readinessScore}
      roleLabel={d.roleLabel}
      notificationCount={d.notificationCount}
      notifications={d.notifications}
      onRefreshNotifications={loadDashboardData}
    >
      <div className="dash-header">
        <h1 className="dash-title motion-enter">{L("Welcome back, {name}", { name: firstName })} 👋</h1>
        <p className="dash-subtitle">{L("Here's your career readiness overview for today.")}</p>
      </div>

      {loadError && (
        <div role="alert" className="m-4 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900 flex items-center justify-between">
          <span>{loadError}</span>
          <button type="button" onClick={loadDashboardData} className="font-semibold underline ml-3">
            {L("Retry")}
          </button>
        </div>
      )}

      {loading && (
        <div className="dash-loading">
          <span>{L("Loading your career dashboard…")}</span>
        </div>
      )}

      {/* Support mark — appears only on the dashboard. */}
      <div className={`dash-support-banner${supportWaiting ? ' is-waiting' : ''}`} role="region" aria-label={t('dashboard.supportTitle')}>
        <span className="dash-support-icon">{StatIcon.support}</span>
        <div className="dash-support-text">
          <strong>{supportWaiting ? t('dashboard.supportWaiting') : t('dashboard.supportTitle')}</strong>
          <span>{supportWaiting ? t('dashboard.supportWaitingHint') : t('dashboard.supportHint')}</span>
        </div>
        <button type="button" className="btn-pill" onClick={() => handleNavigate('support')}>
          {t('dashboard.supportCta')} <span aria-hidden="true" className="inline-block ms-1 rtl:-scale-x-100">→</span>
        </button>
      </div>

      {/* Top Row: Readiness Ring + Next Best Action */}
      <div className="dash-top-row motion-stagger">
        <div
          className="dash-card dash-readiness-card motion-scale-in"
          {...clickableProps((() => handleNavigate('career-journey')))}
          title={L("View Roadmap")}
        >
          <ReadinessRing value={d.readinessScore} />
          <div className="r-label">{L("Readiness Score")}</div>
          <div className="r-sub">{d.roleLabel}</div>
          <button
            type="button"
            className="btn-pill"
            onClick={(e) => {
              e.stopPropagation();
              handleNavigate('career-journey');
            }}
          >
            {L("View Roadmap")} <span aria-hidden="true" className="inline-block ms-1 rtl:-scale-x-100">→</span>
          </button>
        </div>

        <div className="dash-card dash-action-card motion-scale-in">
          <span className="dash-action-tag">⚡ {L("Next Best Action")}</span>
          <h3 dir="auto">{L(d.nextAction.title)}</h3>
          <p dir="auto">{L(d.nextAction.description)}</p>
          <div className="dash-chip-row">
            {d.nextAction.tags.map((tag, idx) => (
              <span key={`${tag}-${idx}`} className="dash-chip">
                {Array.isArray(tag) ? L(...tag) : L(tag)}
              </span>
            ))}
          </div>
          <button
            type="button"
            className="btn-pill"
            style={{ alignSelf: 'flex-start' }}
            onClick={() => handleNavigate(d.nextAction.target)}
          >
            {L(d.nextAction.target === 'skill-assessment' && hasAssessmentInProgress() ? 'Continue Assessment →' : d.nextAction.buttonLabel)}
          </button>
        </div>
      </div>

      {/* Stats Row */}
      <div className="dash-stats-row motion-stagger">
        <div
          className="dash-stat-card"
          {...clickableProps((() => handleNavigate('projects')))}
          title={L("Active Projects")}
        >
          <div className="dash-stat-top">
            <span className="dash-stat-icon">{StatIcon.folder}</span>
            <span className="dash-stat-pill pill-blue">{d.activeProjects === 1 ? L("1 active application") : L("{n} active applications", { n: d.activeProjects })}</span>
          </div>
          <div className="dash-stat-num">{d.activeProjects}</div>
          <div className="dash-stat-label">{L("Active Projects")}</div>
        </div>

        <div
          className="dash-stat-card"
          {...clickableProps((() => handleNavigate('skill-matrix')))}
          title={L("Skills Assessed")}
        >
          <div className="dash-stat-top">
            <span className="dash-stat-icon">{StatIcon.star}</span>
          </div>
          <div className="dash-stat-num">{d.skillsAssessed}</div>
          <div className="dash-stat-label">{L("Skills Assessed")}</div>
        </div>

        <div
          className="dash-stat-card"
          {...clickableProps((() => handleNavigate('career-journey')))}
          title={L("Roadmap Progress")}
        >
          <div className="dash-stat-top">
            <span className="dash-stat-icon">{StatIcon.map}</span>
            <span className="dash-stat-pill pill-green">{d.roadmapPhaseAt ? L("Phase {n} of {m}", d.roadmapPhaseAt) : L("No roadmap yet")}</span>
          </div>
          <div className="dash-stat-num">{d.roadmapPhase}</div>
          <div className="dash-stat-label">{L("Roadmap Progress")}</div>
        </div>

        <div
          className="dash-stat-card"
          {...clickableProps((() => handleNavigate('record')))}
          title={L("Record Items")}
        >
          <div className="dash-stat-top">
            <span className="dash-stat-icon">{StatIcon.file}</span>
            <span className="dash-stat-pill pill-orange">{L("{n} verified", { n: d.verifiedItems })}</span>
          </div>
          <div className="dash-stat-num">{d.recordItems}</div>
          <div className="dash-stat-label">{L("Record Items")}</div>
        </div>
      </div>

      {/* Bottom Row: Top Skill Gaps + Recommended Projects */}
      <div className="dash-bottom-row motion-stagger">
        <div className="dash-panel">
          <div className="dash-panel-head">
            <h3>{L("Top Skill Gaps")}</h3>
            <a role="button" tabIndex={0} onClick={() => handleNavigate('skill-matrix')}>
              {L("View All")} <span aria-hidden="true" className="inline-block ms-1 rtl:-scale-x-100">→</span>
            </a>
          </div>

          {d.skillGaps.length > 0 ? (
            d.skillGaps.map((g) => (
              <div
                className="gap-row"
                key={g.name}
                {...clickableProps((() => handleNavigate('skill-matrix')))}
                title={g.name}
              >
                <div className="gap-row-top">
                  <span className="name">
                    {g.name}
                    {g.isCritical && (
                      <span style={{ color: '#ef4444', fontSize: '0.72rem', marginLeft: '6px', fontWeight: 'bold' }}>
                        {L("Critical")}
                      </span>
                    )}
                  </span>
                  <span className="lv">{L("Lv")} <bdi dir="ltr">{g.level}</bdi></span>
                </div>
                <div className="gap-bar-track" {...meterProps(g.pct, L("Skill gap progress: {name}", { name: g.name }))}>
                  <div
                    className="gap-bar-fill"
                    style={{
                      width: `${Math.max(5, g.pct)}%`,
                      backgroundColor: g.isCritical ? '#ef4444' : g.pct >= 70 ? '#3b8bff' : '#f59e0b',
                    }}
                  />
                </div>
              </div>
            ))
          ) : (
            <div className="dash-empty-state">
              <p>{L("No skill gaps recorded yet.")}</p>
              <button
                type="button"
                className="dash-empty-btn"
                onClick={() => handleNavigate('skill-matrix')}
              >
                {L("Update Skill Matrix")} <span aria-hidden="true" className="inline-block ms-1 rtl:-scale-x-100">→</span>
              </button>
            </div>
          )}
        </div>

        <div className="dash-panel">
          <div className="dash-panel-head">
            <h3>{L("Recommended Projects")}</h3>
            <a role="button" tabIndex={0} onClick={() => handleNavigate('recommendations')}>
              {L("Browse All")} <span aria-hidden="true" className="inline-block ms-1 rtl:-scale-x-100">→</span>
            </a>
          </div>

          {d.recommendedProjects.length > 0 ? (
            d.recommendedProjects.map((p) => (
              <div
                className="proj-row"
                key={`${p.title}-${p.id}`}
                {...clickableProps((() => handleNavigate('recommendations')))}
                title={p.title}
              >
                <span className="proj-avatar" style={{ background: p.color }}>
                  {p.code}
                </span>
                <div className="proj-info">
                  <div className="p-title">{p.title}</div>
                  <div className="p-sub">{[p.company, p.duration].filter(Boolean).join(' · ')}</div>
                </div>
                {p.match != null && <span className="proj-match">{p.match}%</span>}
              </div>
            ))
          ) : (
            <div className="dash-empty-state">
              <p>{L("No project recommendations yet.")}</p>
              <button
                type="button"
                className="dash-empty-btn"
                onClick={() => handleNavigate('recommendations')}
              >
                {L("View recommendations")}
              </button>
            </div>
          )}
        </div>
      </div>
    </AppLayout>
  );
}
