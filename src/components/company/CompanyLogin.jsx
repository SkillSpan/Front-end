import { useState } from 'react';
import './CompanyLogin.css';
import { loginOrganization, saveSession } from '../../api';
import { ShieldCheckIcon, EyeIcon, EyeOffIcon } from './CompanyIcons';
import { useLoginLockout } from '../auth/useLoginLockout';

// The API refuses a pending organization with a tailored message. Until the
// backend confirms a dedicated error code (TODO, to be confirmed), a 403 whose
// message mentions pending / review is treated as "organization under review"
// and sent to the pending screen (Sprint 1, BR-01).
const isPendingOrganizationError = (err) =>
  // US-COMP-03 guide §4: the backend's code is ORGANIZATION_PENDING (branch on code, not message).
  String(err?.code || '').toUpperCase() === 'ORGANIZATION_PENDING' ||
  (err?.status === 403 && /pending|under review|not (yet )?approved/i.test(err?.message || ''));

const CompanyLogin = ({ onBack, onSwitchToRegister, onSwitchToStudentLogin, onForgotPassword, onLoginSuccess, onPendingApproval }) => {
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
      newErrors.email = 'Email address is required';
    } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
      newErrors.email = 'Please enter a valid email address';
    }
    if (!formData.password) {
      newErrors.password = 'Password is required';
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
      setErrors({ general: err.message || 'Unable to log in right now. Please try again.' });
    }
  };

  return (
    <div className="cl-wrapper">
      <div className="cl-card">
        <div className="cl-sidebar">
          <div>
            <div className="cl-brand" aria-label="SkillSpan brand name">
              <span className="cl-brand-wordmark"><span className="brand-skill">Skill</span><span className="brand-span">Span</span></span>
            </div>
            {onBack && (
              <button className="cl-back-btn" onClick={onBack} type="button">← Back to Home</button>
            )}

            <div className="cl-sidebar-content">
              <h2>Welcome Back!</h2>
              <p>Log in to your company account to continue your journey.</p>

              <ul className="cl-features">
                <li>
                  <strong>Access top talent</strong>
                  <span>Connect with skilled graduates and future leaders.</span>
                </li>
                <li>
                  <strong>Post real projects</strong>
                  <span>Share your projects and get quality work.</span>
                </li>
                <li>
                  <strong>Track progress</strong>
                  <span>Monitor projects and evaluate performance.</span>
                </li>
              </ul>
            </div>
          </div>

          <div className="cl-security">
            <ShieldCheckIcon size={30} />
            <div>
              <p className="cl-security-title">Your information is secure</p>
              <p className="cl-security-desc">We protect your data and never share it with anyone.</p>
            </div>
          </div>
        </div>

        <div className="cl-form-col">
          <div className="cl-form-inner">
            <h1 className="cl-heading">Log in to your account</h1>
            <p className="cl-subtext">
              New here? <button type="button" className="cl-link a11y-reset-btn" onClick={onSwitchToRegister}>Create a new account</button>
            </p>

            {lockout.message && <div className="cl-error-alert" role="alert">{lockout.message}</div>}
            {errors.general && <div className="cl-error-alert">{errors.general}</div>}

            <form onSubmit={handleSubmit} noValidate>
              <div className="cl-input-group">
                <label>Email Address</label>
                <input
                  name="email"
                  type="email"
                  className={`cl-input ${errors.email ? 'cl-input-error' : ''}`}
                  placeholder="Email Address"
                  value={formData.email}
                  onChange={handleChange}
                  autoComplete="email"
                />
                {errors.email && <span className="cl-error-text">{errors.email}</span>}
              </div>

              <div className="cl-input-group">
                <label>Enter your password</label>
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
                  <button type="button" className="cl-pass-toggle a11y-reset-btn" onClick={() => setShowPassword((v) => !v)} aria-label={showPassword ? 'Hide password' : 'Show password'} aria-pressed={showPassword}>
                    {showPassword ? <EyeIcon /> : <EyeOffIcon />}
                  </button>
                </div>
                {errors.password && <span className="cl-error-text">{errors.password}</span>}
              </div>

              <div className="cl-forgot-row">
                Forgot password? <button type="button" className="cl-link a11y-reset-btn" onClick={onForgotPassword}>Reset password</button>
              </div>

              <button type="submit" className="cl-submit-btn" disabled={isSubmitting || lockout.locked}>
                {isSubmitting ? 'Logging in...' : lockout.buttonLabel || 'Log in'}
              </button>
            </form>

            {onSwitchToStudentLogin && (
              <p className="cl-switch-text">
                Not a company? <button type="button" className="cl-link a11y-reset-btn" onClick={onSwitchToStudentLogin}>Log in as a student</button>
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default CompanyLogin;
