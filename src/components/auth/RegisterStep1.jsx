import { useState } from 'react';
import { checkEmail, EMAIL_ALREADY_REGISTERED_MESSAGE } from '../../api';
import './RegisterStep1.css';
import { useI18n } from "../../i18n/useI18n";
import { L } from "../../i18n/useUiText";

const RegisterStep1 = ({ onNextSuccess, onNavigateToLogin, initialData, initialErrors }) => {
  useI18n(); // re-render when the language changes
  const [formData, setFormData] = useState({
    fullName: initialData?.fullName || '',
    email: initialData?.email || '',
    password: initialData?.password || '',
    confirmPassword: initialData?.confirmPassword || '',
  });

  const [errors, setErrors] = useState(initialErrors || {});
  const [showPassword, setShowPassword] = useState(false);
  const [checking, setChecking] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData({ ...formData, [name]: value });
    if (errors[name]) setErrors({ ...errors, [name]: '' });
  };

  // Client-side validation first, then a server check that the email is not
  // already registered (POST /api/v1/auth/check-email) so the user sees the
  // error here on step 1. If that check itself can't be completed (network
  // down, endpoint unavailable) we don't block sign-up: the final register
  // request in step 3 still rejects duplicates and sends the user back here.
  const validateClientSide = () => {
    const newErrors = {};
    if (!formData.fullName.trim()) newErrors.fullName = L("Full Name is required.");
    if (!formData.email.trim()) {
      newErrors.email = L("Email Address is required.");
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = L("Please enter a valid email address.");
    }
    if (!formData.password) {
      newErrors.password = L("Password is required.");
    } else if (formData.password.length < 8) {
      newErrors.password = L("Password must be at least 8 characters.");
    }
    if (!formData.confirmPassword) {
      newErrors.confirmPassword = L("Please confirm your password.");
    } else if (formData.password !== formData.confirmPassword) {
      newErrors.confirmPassword = L("Passwords do not match.");
    }
    return newErrors;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (checking) return;
    const clientErrors = validateClientSide();
    if (Object.keys(clientErrors).length > 0) {
      setErrors(clientErrors);
      return;
    }

    const email = formData.email.trim();
    setChecking(true);
    try {
      const { exists, message } = await checkEmail(email);
      if (exists) {
        setErrors({ email: message || EMAIL_ALREADY_REGISTERED_MESSAGE });
        document.getElementById('email')?.focus();
        return;
      }
    } catch {
      // Could not verify - fall through and let the final step validate.
    } finally {
      setChecking(false);
    }
    if (onNextSuccess) onNextSuccess({ ...formData, email });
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
            <span className="step-title">{L("STEP 1 OF 3")}</span>
            <span className="step-percent">33%</span>
          </div>
          <div className="progress-bar">
            <div className="progress-fill" style={{ width: '33%' }}></div>
          </div>

          <div className="form-heading">
            <span className="sub-tag">{L("CREATE ACCOUNT")}</span>
            <h1>{L("Let's Start With the basics")}</h1>
            <p>{L("This helps us set up your account correctly")}</p>
          </div>

          <form onSubmit={handleSubmit} noValidate>
            <div className="input-group">
              <label className="field-label" htmlFor="fullName">
                {L("Full Name")}{" "}<span className="required-star">*</span>
              </label>
              <input
                id="fullName"
                type="text"
                name="fullName"
                placeholder={L("Your full name")}
                value={formData.fullName}
                onChange={handleChange}
                className={errors.fullName ? 'input-error' : ''}
              />
              {errors.fullName && <span className="error-text">{errors.fullName}</span>}
            </div>

            <div className="input-group">
              <label className="field-label" htmlFor="email">
                {L("Email Address")}{" "}<span className="required-star">*</span>
              </label>
              <input
                id="email"
                type="email"
                name="email"
                placeholder="you@example.com"
                value={formData.email}
                onChange={handleChange}
                className={errors.email ? 'input-error' : ''}
              />
              {errors.email && <span className="error-text">{errors.email}</span>}
            </div>

            {/* Password Input with Generate Option */}
            <div className="input-group">
              <label className="field-label" htmlFor="password">
                {L("Password")}{" "}<span className="required-star">*</span>
              </label>
              <div className="password-input-wrapper">
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  name="password"
                  placeholder={L("Create a password")}
                  value={formData.password}
                  onChange={handleChange}
                  className={errors.password ? 'input-error' : ''}
                />
                <button
                  type="button"
                  className="toggle-show-btn"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? L("Hide") : L("Show")}
                </button>
              </div>
              {errors.password && <span className="error-text">{errors.password}</span>}
            </div>

            <div className="input-group">
              <label className="field-label" htmlFor="confirmPassword">
                {L("Confirm Password")}{" "}<span className="required-star">*</span>
              </label>
              <div className="password-input-wrapper">
                <input
                  id="confirmPassword"
                  type={showPassword ? 'text' : 'password'}
                  name="confirmPassword"
                  placeholder={L("Confirm your password")}
                  value={formData.confirmPassword}
                  onChange={handleChange}
                  className={errors.confirmPassword ? 'input-error' : ''}
                />
                <button
                  type="button"
                  className="toggle-show-btn"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? L("Hide") : L("Show")}
                </button>
              </div>
              {errors.confirmPassword && (
                <span className="error-text">{errors.confirmPassword}</span>
              )}
            </div>

            <button
              type="submit"
              className="btn-next"
              disabled={checking}
              style={checking ? { opacity: 0.7, cursor: 'not-allowed' } : undefined}
            >
              {checking ? L("Checking…") : L("Next →")}
            </button>
          </form>

          <p className="login-prompt">
            {L("Already Have a company account?")}
            <button type="button" className="login-link a11y-reset-btn" onClick={onNavigateToLogin}>
              {L("log in")}
            </button>
          </p>
        </div>
      </div>
    </div>
  );
};

export default RegisterStep1;