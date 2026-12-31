import React, { useState } from 'react';
import './ForgotPassword.css';
import { forgotPassword } from '../../api';
import { useI18n } from "../../i18n/useI18n";
import { L } from "../../i18n/useUiText";

const ForgotPassword = ({ onBackToLogin, onContinueToVerify }) => {
  useI18n(); // re-render when the language changes
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!email.trim()) {
      setError(L("Email address is required"));
      return;
    } else if (!/\S+@\S+\.\S+/.test(email)) {
      setError(L("Please enter a valid email address"));
      return;
    }

    setError('');
    setIsSubmitting(true);
    try {
      await forgotPassword(email.trim());
      setIsSubmitted(true);
    } catch (err) {
      setError(err.message || L("Unable to send the reset code. Please try again."));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="forgot-wrapper">
      <div className="forgot-card">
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

        <div className="form-right-forgot">
          {isSubmitted ? (
            <>
              <div className="fp-icon fp-icon-mail" aria-hidden="true" />

              <h1 className="forgot-heading fp-heading fp-heading-sent">{L("Check your email")}</h1>
              <p className="forgot-subtitle fp-subtitle fp-subtitle-sent">
                {L("A 6-digit reset code has been sent to your email address")}{" "}<strong>{email}</strong>.
                {' '}{L("Please check your inbox (and spam folder) and enter the code on the next screen.")}
                {' '}{L("The code will expire in 10 minutes.")}
              </p>

              <button
                type="button"
                className="btn-send-link fp-btn"
                onClick={() => onContinueToVerify && onContinueToVerify(email)}
              >
                {L("Continue to Verify")}
              </button>
            </>
          ) : (
            <>
              <div className="fp-icon fp-icon-lock" aria-hidden="true" />

              <h1 className="forgot-heading fp-heading">{L("Reset Your Password")}</h1>
              <p className="forgot-subtitle fp-subtitle">
                {L("Please enter the email address associated with your account, and we will send you a password reset link.")}
              </p>

              <form className="fp-form" onSubmit={handleSubmit} noValidate>
                <div className="input-group fp-input-group">
                  <input
                    type="email"
                    className={`forgot-input ${error ? 'input-error' : ''}`}
                    placeholder={L("Email Address")}
                    aria-label={L("Email Address")}
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      setError('');
                    }}
                  />
                  {error && <span className="error-text">{error}</span>}
                </div>

                <button type="submit" className="btn-send-link fp-btn" disabled={isSubmitting}>
                  {isSubmitting ? L("Sending...") : L("Send Reset Link")}
                </button>

                <div className="back-link-container fp-back">
                  <button type="button" onClick={onBackToLogin} className="link-action a11y-reset-btn">{L("← Back to Log in")}</button>
                </div>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default ForgotPassword;