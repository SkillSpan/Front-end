import { useState } from 'react';
import './RegisterStep2.css';
import { clickableProps } from '../../utils/a11y';
import { useI18n } from "../../i18n/useI18n";
import { L } from "../../i18n/useUiText";

const RegisterStep2 = ({ onNextSuccess, onBack, introText }) => {
  useI18n(); // re-render when the language changes
  // The default value is null to avoid selecting the learner option automatically
  const [academicStatus, setAcademicStatus] = useState(null); 
  const [error, setError] = useState('');

  const handleSelect = (status) => {
    setAcademicStatus(status);
    if (error) setError('');
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!academicStatus) {
      setError(L("Please select your academic status before proceeding."));
      return;
    }
    if (onNextSuccess) {
      onNextSuccess({ academicStatus });
    }
  };

  return (
    <div className="register-wrapper">
      <div className="register-card">
        {/* Left Dark Sidebar */}
        <div className="sidebar-left">
          <div className="sidebar-brand">SkillSpan</div>
          <div className="sidebar-content">
            <h2>{L("Start Your")}<br />{L("Career Journey")}</h2>
            <p className="sidebar-desc">
              {L("From education to your first opportunity in clear, verified steps")}
            </p>

            <ul className="features-list">
              <li>
                <span className="icon"><img src="/image/icon-readiness.png" alt={L("Readiness")} /></span>
                <span>{L("Assess your real readiness")}</span>
              </li>
              <li>
                <span className="icon"><img src="/image/icon-roadmap.png" alt={L("Roadmap")} /></span>
                <span>{L("A roadmap built for you")}</span>
              </li>
              <li>
                <span className="icon"><img src="/image/icon-projects.png" alt={L("Projects")} /></span>
                <span>{L("Real projects from companies")}</span>
              </li>
              <li>
                <span className="icon"><img src="/image/icon-record.png" alt={L("Record")} /></span>
                <span>{L("A verified professional record")}</span>
              </li>
            </ul>
          </div>
        </div>

        {/* Right Form Container */}
        <div className="form-right">
          <div className="step-header">
            <span className="step-title">{L("STEP 2 OF 3")}</span>
            <span className="step-percent">66%</span>
          </div>
          <div className="progress-bar">
            <div className="progress-fill" style={{ width: '66%' }}></div>
          </div>

          <div className="form-heading">
            <span className="sub-tag">{L("ACADEMIC STATUS")}</span>
            <h1>{L("Where are you right now?")}</h1>
            <p>{L("This helps us tailor your experience")}</p>
          </div>

          {introText && (
            <div style={{
              color: '#93c5fd',
              fontSize: '0.85rem',
              background: 'rgba(59, 130, 246, 0.08)',
              border: '1px solid rgba(59, 130, 246, 0.2)',
              borderRadius: '8px',
              padding: '8px 12px',
              marginBottom: '14px'
            }}>
              {introText}
            </div>
          )}

          {error && <div className="server-error-banner">{error}</div>}

          <div className="options-container" role="radiogroup" aria-label={L("Academic status")}>
            {/* Student Card */}
            <div
              className={`option-card ${academicStatus === 'student' ? 'selected-card' : ''}`}
              {...clickableProps(() => handleSelect('student'), 'radio')} aria-checked={academicStatus === 'student'}
            >
              <div className="option-icon" aria-hidden="true"></div>
              <div className="option-text">
                <h3>{L("Student")}</h3>
                <p>{L("Currently pursuing my degree")}</p>
              </div>
            </div>

            {/* Graduate Card */}
            <div
              className={`option-card ${academicStatus === 'graduate' ? 'selected-card' : ''}`}
              {...clickableProps(() => handleSelect('graduate'), 'radio')} aria-checked={academicStatus === 'graduate'}
            >
              <div className="option-icon" aria-hidden="true"></div>
              <div className="option-text">
                <h3>{L("Graduate")}</h3>
                <p>{L("Completed my academic studies")}</p>
              </div>
            </div>

            {/* Professional Card */}
            <div
              className={`option-card ${academicStatus === 'employed' ? 'selected-card' : ''}`}
              {...clickableProps(() => handleSelect('employed'), 'radio')} aria-checked={academicStatus === 'employed'}
            >
              <div className="option-icon" aria-hidden="true"></div>
              <div className="option-text">
                <h3>{L("Professional")}</h3>
                <p>{L("Currently working in a professional role")}</p>
              </div>
            </div>
          </div>

          {/* Navigation Action Buttons */}
          <div className="action-buttons">
            <button type="button" className="btn-back" onClick={onBack}>
              <svg className="btn-arrow" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M21 12H3M10 5l-7 7 7 7" /></svg>
              {L("Back")}
            </button>
            <button type="button" className="btn-next-step" onClick={handleSubmit}>
              {L("Next")}
              <svg className="btn-arrow" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 12h18M14 5l7 7-7 7" /></svg>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default RegisterStep2;