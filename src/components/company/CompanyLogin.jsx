import { useState } from 'react';
import './CompanyLogin.css';
import { loginOrganization, saveSession } from '../../api';
import { ShieldCheckIcon, EyeIcon, EyeOffIcon } from './CompanyIcons';
import { useLoginLockout } from '../auth/useLoginLockout';
import { useI18n } from "../../i18n/useI18n";
import { L } from "../../i18n/useUiText";

// The API refuses a pending organization with a tailored message. Until the
// backend confirms a dedicated error code (TODO, to be confirmed), a 403 whose
// message mentions pending / review is treated as "organization under review"
// and sent to the pending screen (Sprint 1, BR-01).
const isPendingOrganizationError = (err) =>
  // US-COMP-03 guide §4: the backend's code is ORGANIZATION_PENDING (branch on code, not message).
  String(err?.code || '').toUpperCase() === 'ORGANIZATION_PENDING' ||
  (err?.status === 403 && /pending|under review|not (yet )?approved|قيد (المراجعة|الانتظار)|بانتظار|لم (تتم|يتم) (الموافقة|اعتماد)/i.test(err?.message || ''));

const CompanyLogin = ({ onBack, onSwitchToRegister, onSwitchToStudentLogin, onForgotPassword, onLoginSuccess, onPendingApproval }) => {
  useI18n(); // re-render when the language changes
  const [formData, setFormData] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  // 429 on organization login (US-REL-01 AC-02): see auth/useLoginLockout.js.
  const lockout = useLoginLockout();

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    setErrors({ ...errors, [e.target.name]: '', general: '' });
    lockout.dismiss();
  };

  const validate = () => {
    const newErrors = {};
    if (!formData.email.trim()) {
      newErrors.email = L("Email address is required");
    } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
      newErrors.email = L("Please enter a valid email address");
    }
    if (!formData.password) {
      newErrors.password = L("Password is required");
    }
    return newErrors;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (lockout.locked) return;
    lockout.dismiss();
    const clientErrors = validate();
    if (Object.keys(clientErrors).length > 0) {
      setErrors(clientErrors);
      return;
    }

    setIsSubmitting(true);
    setErrors({});
    try {
      const res = await loginOrganization(formData.email.trim(), formData.password);
      // POST /api/v1/auth/login/organization → { user, organizations, token,
      // token_type, redirect_url } (US-COMP-03 guide §7). redirect_url (e.g.
      // "/company/dashboard") says where to go; App.jsx honours it.
      const { user, organizations, token, redirect_url: redirectUrl } = res.data || {};

      // Persist the session in a same-site, path-scoped cookie (see
      // utils/cookies.js) instead of localStorage.
      // The trimmed copy saveSession() keeps (with `organizations` on it) is
      // also what the app holds in memory (US-REL-01 AC-07).
      const stored = saveSession({ token, user, organizations });

      setIsSubmitting(false);
      if (onLoginSuccess) onLoginSuccess({ user: stored || user, organizations: stored?.organizations ?? organizations, token, redirectUrl });
    } catch (err) {
      setIsSubmitting(false);
      if (lockout.start(err)) return;
      if (onPendingApproval && isPendingOrganizationError(err)) {
        onPendingApproval({ email: formData.email.trim() });
        return;
      }
      // The API already returns tailored messages for a pending or
      // rejected organization, and for bad credentials — surface it as-is.
      setErrors({ general: err.message || L("Unable to log in right now. Please try again.") });
    }
  };

  return (
    <div className="cl-wrapper">
      <div className="cl-card">
        <div className="cl-sidebar">
          <div>
            <div className="cl-brand" aria-label={L("SkillSpan brand name")}>
              <span className="cl-brand-wordmark"><span className="brand-skill">Skill</span><span className="brand-span">Span</span></span>
            </div>
            {onBack && (
              <button className="cl-back-btn" onClick={onBack} type="button">{L("← Back to Home")}</button>
            )}

            <div className="cl-sidebar-content">
              <h2>{L("Welcome Back!")}</h2>
              <p>{L("Log in to your company account to continue your journey.")}</p>

              <ul className="cl-features">
                <li>
                  <strong>{L("Access top talent")}</strong>
                  <span>{L("Connect with skilled graduates and future leaders.")}</span>
                </li>
                <li>
                  <strong>{L("Post real projects")}</strong>
                  <span>{L("Share your projects and get quality work.")}</span>
                </li>
                <li>
                  <strong>{L("Track progress")}</strong>
                  <span>{L("Monitor projects and evaluate performance.")}</span>
                </li>
              </ul>
            </div>
          </div>

          <div className="cl-security">
            <ShieldCheckIcon size={30} />
            <div>
              <p className="cl-security-title">{L("Your information is secure")}</p>
              <p className="cl-security-desc">{L("We protect your data and never share it with anyone.")}</p>
            </div>
          </div>
        </div>

        <div className="cl-form-col">
          <div className="cl-form-inner">
            <h1 className="cl-heading">{L("Log in to your account")}</h1>
            <p className="cl-subtext">
              {L("New here?")}{" "}<button type="button" className="cl-link a11y-reset-btn" onClick={onSwitchToRegister}>{L("Create a new account")}</button>
            </p>

            {lockout.message && <div className="cl-error-alert" role="alert">{lockout.message}</div>}
            {errors.general && <div className="cl-error-alert">{errors.general}</div>}

            <form onSubmit={handleSubmit} noValidate>
              <div className="cl-input-group">
                <label>{L("Email Address")}</label>
                <input
                  name="email"
                  type="email"
                  className={`cl-input ${errors.email ? 'cl-input-error' : ''}`}
                  placeholder={L("Email Address")}
                  value={formData.email}
                  onChange={handleChange}
                  autoComplete="email"
                />
                {errors.email && <span className="cl-error-text">{errors.email}</span>}
              </div>

              <div className="cl-input-group">
                <label>{L("Enter your password")}</label>
                <div className="cl-pass-wrap">
                  <input
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    className={`cl-input ${errors.password ? 'cl-input-error' : ''}`}
                    placeholder="password"
                    value={formData.password}
                    onChange={handleChange}
                    autoComplete="current-password"
                  />
                  <button type="button" className="cl-pass-toggle a11y-reset-btn" onClick={() => setShowPassword((v) => !v)} aria-label={showPassword ? L("Hide password") : L("Show password")} aria-pressed={showPassword}>
                    {showPassword ? <EyeIcon /> : <EyeOffIcon />}
                  </button>
                </div>
                {errors.password && <span className="cl-error-text">{errors.password}</span>}
              </div>

              <div className="cl-forgot-row">
                {L("Forgot password?")}{" "}<button type="button" className="cl-link a11y-reset-btn" onClick={onForgotPassword}>{L("Reset password")}</button>
              </div>

              <button type="submit" className="cl-submit-btn" disabled={isSubmitting || lockout.locked}>
                {isSubmitting ? L("Logging in...") : lockout.buttonLabel || L("Log in")}
              </button>
            </form>

            {onSwitchToStudentLogin && (
              <p className="cl-switch-text">
                {L("Not a company?")}{" "}<button type="button" className="cl-link a11y-reset-btn" onClick={onSwitchToStudentLogin}>{L("Log in as a student")}</button>
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default CompanyLogin;
