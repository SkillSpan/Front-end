import './SkillAssessmentIntro.css';
import { useI18n } from "../../i18n/useI18n";
import { L } from "../../i18n/useUiText";
import LangButton from '../auth/LangButton';

// Mirrors the question set in SkillAssessment.jsx - kept as a small summary
// here so the intro screen and the actual quiz never drift apart on counts.
const CATEGORY_PREVIEW = [
  { label: 'Role-specific skills', detail: 'Questions match the career role you pick' },
  { label: 'Core concepts', detail: 'Short questions on each required skill' },
  { label: 'Instant scoring', detail: 'Your readiness % reflects your answers' },
];

const StarIcon = () => (
  <svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" fill="currentColor">
    <path d="M12 2.5l2.9 6.5 7.1.7-5.4 4.7 1.7 7-6.3-3.9-6.3 3.9 1.7-7L2 9.7l7.1-.7z" />
  </svg>
);

const ClockIcon = () => (
  <svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
    <circle cx="12" cy="12" r="9" />
    <path d="M12 7v5l3.2 2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const ClipboardIcon = () => (
  <svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
    <rect x="6" y="4" width="12" height="17" rx="2" />
    <path d="M9 4a1 1 0 011-1h4a1 1 0 011 1v1H9V4z" />
    <path d="M9 11h6M9 15h6" strokeLinecap="round" />
  </svg>
);

const LockIcon = () => (
  <svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
    <rect x="5" y="10" width="14" height="10" rx="2" />
    <path d="M8 10V7a4 4 0 018 0v3" strokeLinecap="round" />
  </svg>
);

const ChevronRightIcon = () => (
  <svg className="dir-icon" aria-hidden="true" focusable="false" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <path d="M9 6l6 6-6 6" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const EXPECTATIONS = [
  'Answer questions tailored to the career role in your profile',
  'Answer questions on the skills that role requires',
  'See your readiness percentage based on how you answered',
  'Your results immediately initialize your Skill Matrix and unlock your roadmap',
  'Progress is auto-saved — exit any time and continue from where you left off',
];

/**
 * Landing screen for the Baseline Skill Assessment - sits between Profile
 * Setup and the 12-question quiz in the registration wizard
 * (see AssessmentWizard.jsx). Purely informational; `onStart` moves on to
 * the actual questions.
 */
const SkillAssessmentIntro = ({
  onStart,
  onEditProfile,
  profileLoading = false,
  profileReady = false,
  startError = '',
  starting = false,
}) => {
  useI18n(); // re-render when the language changes
  return (
    <div className="assessment-intro-page">
      <header className="assessment-topbar">
        <div className="assessment-topbar-brand">
          <span className="assessment-brand-badge">
            <img src="/image/logo.png" alt="" />
          </span>
          SkillSpan
          <span className="assessment-topbar-divider" />
          <span className="assessment-topbar-title">{L("Skill Assessment")}</span>
        </div>

        <span className="assessment-topbar-meta" style={{ marginInlineStart: 'auto' }}>{L("Step 3 of 4: Assessment")}</span>
        <LangButton />
      </header>

      <div className="assessment-intro-body">
        <aside className="assessment-intro-sidebar">
          <div className="assessment-intro-icon-wrap">
            <span className="assessment-intro-icon-tag">{L("Role-based")}</span>
            <div className="assessment-intro-icon-box">
              <StarIcon />
            </div>
            <span className="assessment-intro-icon-time">{L("~10 minutes")}</span>
          </div>

          <h2 className="assessment-intro-heading">{L("Baseline Skill Assessment")}</h2>
          <p className="assessment-intro-subtext">
            {L("Your responses build the foundation of a personalized career roadmap and Skill Matrix.")}
          </p>

          <ul className="assessment-intro-categories">
            {CATEGORY_PREVIEW.map((cat) => (
              <li key={cat.label} className="assessment-intro-category">
                <div>
                  <strong>{L(cat.label)}</strong>
                  <span>{L(cat.detail)}</span>
                </div>
                <ChevronRightIcon />
              </li>
            ))}
          </ul>
        </aside>

        <main className="assessment-intro-main">
          <span className="assessment-intro-eyebrow">
            <span className="assessment-intro-eyebrow-dot" />
            {L("Baseline Assessment")}
          </span>

          <h1 className="assessment-intro-title">{L("Ready to measure your starting point?")}</h1>
          <p className="assessment-intro-desc">
            {L("This short assessment helps SkillSpan understand your current skill levels and career goals — so we can build a roadmap that's truly tailored to you.")}
          </p>

          <div className="assessment-intro-stats">
            <div className="assessment-intro-stat">
              <ClockIcon />
              <strong>{L("~10 min")}</strong>
              <span>{L("Estimated time")}</span>
            </div>
            <div className="assessment-intro-stat">
              <ClipboardIcon />
              <strong>{L("Tailored")}</strong>
              <span>{L("Questions for your chosen role")}</span>
            </div>
            <div className="assessment-intro-stat">
              <LockIcon />
              <strong>{L("Private")}</strong>
              <span>{L("Only you see results")}</span>
            </div>
          </div>

          <div className="assessment-intro-expect-card">
            <h3>{L("What to expect")}</h3>
            <ul>
              {EXPECTATIONS.map((item) => (
                <li key={item}>
                  <span className="assessment-intro-expect-dot" />
                  {L(item)}
                </li>
              ))}
            </ul>
          </div>

          {profileLoading && (
            <p role="status" className="assessment-intro-wait">
              {L("Just a moment — we're loading your profile. The button will be ready shortly.")}
            </p>
          )}
          {!profileLoading && !profileReady && (
            <p role="status" className="assessment-career-role-status">
              {L("Choose a career role in your profile to begin.")}{" "}<button type="button" onClick={onEditProfile}>{L("Complete your profile")}</button>
            </p>
          )}
          {startError && <p role="alert" className="assessment-career-role-error">{startError}</p>}
          <button
            type="button"
            className="assessment-intro-start"
            onClick={onStart}
            disabled={starting || profileLoading || !profileReady}
          >
            {starting ? L("Preparing your questions...") : L("Start Assessment")}
            {!starting && <ChevronRightIcon />}
          </button>
          <p className="assessment-intro-autosave">
            {L("Your progress is saved automatically — you can exit and resume at any time")}
          </p>
        </main>
      </div>
    </div>
  );
};

export default SkillAssessmentIntro;
