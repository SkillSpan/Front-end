import { useMemo } from 'react';
import { loadSavedAnswers } from './assessmentStorage';
import { getQuestionBank, computeProgress, firstUnansweredIndex, countAnsweredInSection } from './assessmentQuestions';
import './SkillAssessmentResume.css';
import { useI18n } from "../../i18n/useI18n";
import { getCurrentLang } from "../../i18n/currentLang";
import { L } from "../../i18n/useUiText";
import LangButton from '../auth/LangButton';

// ---------------------------------------------------------------------------
// "8. Resume state" - "Continue Assessment". Shown at the assessment's
// index route instead of the intro screen whenever the learner has
// in-progress answers saved from a previous "Save & Exit" (see
// AssessmentWizard.jsx, which decides Intro vs. Resume by checking
// assessmentStorage.js). `onContinue` jumps straight into the questions
// screen, which itself resumes at the first unanswered question.
// `onStartOver` clears the saved answers and restarts from question 1.
// ---------------------------------------------------------------------------

const ClockIcon = () => (
  <svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
    <circle cx="12" cy="12" r="9" />
    <path d="M12 7v5l3.2 2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const ChevronRightIcon = () => (
  <svg className="dir-icon" aria-hidden="true" focusable="false" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <path d="M9 6l6 6-6 6" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const SkillAssessmentResume = ({ onContinue, onStartOver }) => {
  useI18n(); // re-render when the language changes
  const answers = useMemo(() => loadSavedAnswers(), []);

  const bank = useMemo(() => getQuestionBank(), []);
  const SECTIONS = bank.sections;
  const TOTAL_QUESTIONS = bank.total;
  const { answered: answeredCount, remaining, percent } = computeProgress(answers, bank.questions);

  const nextIndex = firstUnansweredIndex(answers, bank.questions);
  const nextQuestion = bank.questions[nextIndex];

  const sectionsWithProgress = useMemo(
    () =>
      SECTIONS.map((s) => {
        const answeredInSection = countAnsweredInSection(s, answers);
        return { ...s, answeredInSection, complete: answeredInSection === s.questions.length };
      }),
    [answers, SECTIONS]
  );

  return (
    <div className="assessment-resume-page">
      <header className="assessment-topbar">
        <div className="assessment-topbar-brand">
          <span className="assessment-brand-badge">
            <img src="/image/logo.png" alt="" />
          </span>
          SkillSpan
          <span className="assessment-topbar-divider" />
          <span className="assessment-topbar-title">{L("Skill Assessment")}</span>
        </div>
        <span className="assessment-topbar-meta assessment-resume-topbar-meta">
          {L("Step 3 of 4: Assessment")}
        </span>
        <LangButton />
      </header>

      <div className="assessment-resume-body">
        <section className="assessment-resume-card assessment-resume-main">
          <div className="assessment-resume-icon-box">
            <ClockIcon />
          </div>

          <span className="assessment-resume-badge">
            <span className="assessment-resume-badge-dot" />
            {L("Assessment In Progress")}
          </span>

          <h1 className="assessment-resume-title">{L("Pick up where you left off")}</h1>
          <p className="assessment-resume-desc">
            {L("You completed")}{" "}{answeredCount}{" "}{L("of")}{" "}{TOTAL_QUESTIONS}{" "}{L("questions. Your progress has been saved and is ready to continue.")}
          </p>

          <div className="assessment-resume-progress-row">
            <span>{L("Progress saved")}</span>
            <strong>{percent}{L("% complete")}</strong>
          </div>
          <div className="assessment-resume-progress-track">
            <div className="assessment-resume-progress-fill" style={{ width: `${percent}%` }} />
          </div>
          <div className="assessment-resume-progress-meta">
            <span>{answeredCount}{" "}{L("answered")}</span>
            <span>{remaining}{" "}{L("remaining")}</span>
          </div>

          <button type="button" className="assessment-resume-continue" onClick={onContinue}>
            {L("Continue Assessment")}{" "}<ChevronRightIcon />
          </button>
          <button type="button" className="assessment-resume-restart" onClick={onStartOver}>
            {L("Start Over from the Beginning")}
          </button>
        </section>

        <section className="assessment-resume-card assessment-resume-sections">
          <div className="assessment-resume-card-title">{L("Section Progress")}</div>

          <div className="assessment-resume-section-list">
            {sectionsWithProgress.map((s) => (
              <div key={s.key} className="assessment-resume-section">
                <span className={`assessment-resume-section-icon ${s.complete ? 'complete' : ''}`} />
                <div className="assessment-resume-section-info">
                  <div className="assessment-resume-section-row">
                    <span>{s.label}</span>
                    <span className={s.complete ? 'complete' : ''}>
                      {s.answeredInSection}/{s.questions.length}
                    </span>
                  </div>
                  <div className="assessment-resume-section-track">
                    <div
                      className={`assessment-resume-section-fill ${s.complete ? 'complete' : ''}`}
                      style={{ width: `${(s.answeredInSection / s.questions.length) * 100}%` }}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>

          {nextQuestion && (
            <div className="assessment-resume-next">
              <div className="assessment-resume-next-eyebrow">{L("Next Question")}</div>
              <p dir="auto">{(getCurrentLang() === 'ar' && nextQuestion.promptAr) || nextQuestion.prompt}</p>
              <span className="assessment-resume-next-tag">{nextQuestion.skill}</span>
            </div>
          )}
        </section>
      </div>
    </div>
  );
};

export default SkillAssessmentResume;