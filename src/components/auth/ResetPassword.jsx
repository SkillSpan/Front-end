import React, { useState } from 'react';
import './ResetPassword.css';
import { resetPassword } from '../../api';
import { useI18n } from "../../i18n/useI18n";
import { L } from "../../i18n/useUiText";

const ResetPassword = ({
  email,
  otp,
  onBackToVerify,
  onSuccess,
}) => {
  useI18n(); // re-render when the language changes
  // New password data
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  // Error and loading states
  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();

    const newErrors = {};

    // Validate that a password is provided
    if (!password) {
      newErrors.password = L("Password is required");
    } else if (password.length < 8) {
      newErrors.password = L("Password must be at least 8 characters");
    }

    // Validate that the passwords match
    if (!confirmPassword) {
      newErrors.confirmPassword = L("Please confirm your password");
    } else if (confirmPassword !== password) {
      newErrors.confirmPassword = L("Passwords do not match");
    }

    // Ensure verification-page data is available
    if (!email || !otp) {
      newErrors.general =
        L("Reset session is missing. Please verify the code again.");
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    setErrors({});
    setIsSubmitting(true);

    try {
      // Send password reset data to the backend
      await resetPassword({
        email,
        otp,
        password,
        password_confirmation: confirmPassword,
      });

      // Navigate to the success screen only after backend confirmation
      if (typeof onSuccess === 'function') {
        onSuccess();
      }
    } catch (error) {
      setErrors({
        general:
          error.message ||
          L("Unable to reset your password. Please try again."),
        password: error.errors?.password?.[0] || '',
        confirmPassword:
          error.errors?.password_confirmation?.[0] || '',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="reset-password-wrapper">
      <div className="reset-password-card">

        {/* Sidebar */}
        <div className="reset-sidebar">
          <div>
            <div className="reset-brand">
              <span className="white">Skill</span>
              <span className="blue">Span</span>
            </div>

            <div className="reset-sidebar-content">
              <h2>{L("Start Your Career Journey")}</h2>

              <p>
                {L("From education to your first opportunity in clear, verified steps")}
              </p>

              <ul className="reset-features">
                <li>
                  <span className="reset-feature-icon">
                    <img src="/image/icon-readiness.png" alt={L("Readiness")} />
                  </span>
                  <span>{L("Assess your real readiness")}</span>
                </li>

                <li>
                  <span className="reset-feature-icon">
                    <img src="/image/icon-roadmap.png" alt={L("Roadmap")} />
                  </span>
                  <span>{L("A roadmap built for you")}</span>
                </li>

                <li>
                  <span className="reset-feature-icon">
                    <img src="/image/icon-projects.png" alt={L("Projects")} />
                  </span>
                  <span>{L("Real projects from companies")}</span>
                </li>

                <li>
                  <span className="reset-feature-icon">
                    <img src="/image/icon-record.png" alt={L("Record")} />
                  </span>
                  <span>{L("A verified professional record")}</span>
                </li>
              </ul>
            </div>
          </div>
        </div>

        {/* Password change section */}
        <div className="reset-form-column">
          <div className="reset-form-inner">
            <div className="reset-icon" aria-hidden="true" />

            <h1 className="reset-heading">{L("Reset Your Password")}</h1>

            <p className="reset-subtext">{L("Enter your new password below.")}</p>

            {/* General error message */}
            {errors.general && (
              <div className="reset-error">
                <span className="reset-error-icon">!</span>
                <span>{errors.general}</span>
              </div>
            )}

            <form className="reset-form" onSubmit={handleSubmit} noValidate>

              {/* New password — the design does not show a visible label here */}
              <div className="reset-input-group">
                <label htmlFor="reset-new-password" className="reset-sr-only">{L("New Password")}</label>

                <div className="reset-password-field">
                  <input
                    id="reset-new-password"
                    type={showPassword ? 'text' : 'password'}
                    className={
                      errors.password
                        ? 'reset-input reset-input-error'
                        : 'reset-input'
                    }
                    placeholder={L("Enter new password")}
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      setErrors((prev) => ({
                        ...prev,
                        password: '',
                        general: '',
                      }));
                    }}
                    autoComplete="new-password"
                  />
                <button
                  type="button"
                  className="reset-toggle-btn"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? L("Hide password") : L("Show password")}
                >
                  {showPassword ? (
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                      <circle cx="12" cy="12" r="3" />
                    </svg>
                  ) : (
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
                      <line x1="1" y1="1" x2="23" y2="23" />
                    </svg>
                  )}
                </button>
                </div>

                {errors.password && (
                  <span className="reset-error-text">
                    {errors.password}
                  </span>
                )}
              </div>

              {/* Confirm password */}
              <div className="reset-input-group">
                <label htmlFor="reset-confirm-password">{L("Confirm New Password")}</label>

                <div className="reset-password-field">
                  <input
                    id="reset-confirm-password"
                    type={showConfirm ? 'text' : 'password'}
                    className={
                      errors.confirmPassword
                        ? 'reset-input reset-input-error'
                        : 'reset-input'
                    }
                    placeholder={L("Re-enter new password")}
                    value={confirmPassword}
                    onChange={(e) => {
                      setConfirmPassword(e.target.value);
                      setErrors((prev) => ({
                        ...prev,
                        confirmPassword: '',
                        general: '',
                      }));
                    }}
                    autoComplete="new-password"
                  />
                <button
                  type="button"
                  className="reset-toggle-btn"
                  onClick={() => setShowConfirm((prev) => !prev)}
                  aria-label={showConfirm ? L("Hide password") : L("Show password")}
                >
                  {showConfirm ? (
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                      <circle cx="12" cy="12" r="3" />
                    </svg>
                  ) : (
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
                      <line x1="1" y1="1" x2="23" y2="23" />
                    </svg>
                  )}
                </button>
                </div>

                {errors.confirmPassword && (
                  <span className="reset-error-text">
                    {errors.confirmPassword}
                  </span>
                )}
              </div>

              <button
                type="submit"
                className="reset-submit-button"
                disabled={isSubmitting}
              >
                {isSubmitting
                  ? L("Resetting...")
                  : L("Reset Password")}
              </button>
            </form>

            <button
              type="button"
              className="reset-back-button"
              onClick={onBackToVerify}
            >
              {L("← Back to verification code")}
            </button>

          </div>
        </div>
      </div>
    </div>
  );
};

export default ResetPassword;