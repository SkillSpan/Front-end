import { useState } from 'react';
import './CompanyRegister.css';
import { ShieldCheckIcon, LockIcon, EyeIcon, EyeOffIcon } from './CompanyIcons';
import { useI18n } from "../../i18n/useI18n";
import { L } from "../../i18n/useUiText";

const CompanyStep1 = ({ onNextSuccess, onNavigateToLogin, onBack, initialData }) => {
  useI18n(); // re-render when the language changes
  const [formData, setFormData] = useState({
    name: initialData?.name || initialData?.administratorName || '',
    email: initialData?.email || '',
    phone: initialData?.phone || '',
    password: initialData?.password || '',
    confirmPassword: initialData?.confirmPassword || ''
  });

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [error, setError] = useState('');

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleNext = (e) => {
    e.preventDefault();

    if (!formData.name || !formData.email || !formData.phone || !formData.password || !formData.confirmPassword) {
      setError(L("Please fill in all fields."));
      return;
    }

    if (formData.password.length < 8) {
      setError(L("Password must be at least 8 characters long."));
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      setError(L("Passwords do not match."));
      return;
    }

    setError('');
    onNextSuccess({ ...formData, administratorName: formData.name });
  };

  return (
    <div className="company-step1-container">
      <div className="company-step1-card">
        <div className="company-step1-sidebar">
          <div>
            <div className="company-step1-brand" aria-label={L("SkillSpan brand name")}>
              <span className="brand-wordmark"><span className="brand-skill">Skill</span><span className="brand-span">Span</span></span>
            </div>

            <ul className="company-step1-steps">
              <li className="company-step1-step-item active">
                <span className="c-indicator"></span>
                <span>{L("1. Account Details")}</span>
              </li>
              <li className="company-step1-step-item">
                <span className="c-indicator"></span>
                <span>{L("2. Company Information")}</span>
              </li>
              <li className="company-step1-step-item">
                <span className="c-indicator"></span>
                <span>{L("3. Verification & Documents")}</span>
              </li>
              <li className="company-step1-step-item">
                <span className="c-indicator"></span>
                <span>{L("4. Terms & Agreement")}</span>
              </li>
              <li className="company-step1-step-item">
                <span className="c-indicator"></span>
                <span>{L("5. Confirmation Screen")}</span>
              </li>
            </ul>
          </div>

          <div className="company-step1-sec-badge">
            <span className="sec-icon"><ShieldCheckIcon /></span>
            <div>
              <p className="sec-t">{L("Your information is secure")}</p>
              <p className="sec-d">{L("We protect your data and never share it with anyone.")}</p>
            </div>
          </div>
        </div>

        <div className="company-step1-form-sec">
          <div className="c-center-col">
            <div className="company-step1-header">
              <h2>{L("Welcome to Registration")}</h2>
              <span className="c-step-badge">{L("Step 1")}</span>
            </div>
            <div className="company-step1-scroll">

            {error && <div style={{ color: '#ef4444', marginBottom: '15px', fontSize: '14px' }}>{error}</div>}

            <form onSubmit={handleNext} className="company-step1-form" lang="en">
              <div className="c-input-group">
                <label>{L("Full Name")}</label>
                <input
                  type="text"
                  name="name"
                  placeholder={L("e.g., Alex Smith")}
                  value={formData.name}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="c-input-group">
                <label>{L("Email Address")}</label>
                <input
                  type="email"
                  name="email"
                  placeholder={L("e.g., alex.smith@example.com")}
                  value={formData.email}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="c-input-group">
                <label>{L("Phone Number")}</label>
                <input
                  type="text"
                  name="phone"
                  placeholder="e.g., +1-555-0199"
                  value={formData.phone}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="c-input-group">
                <label>{L("Password")}</label>
                <div className="c-pass-wrap">
                  <input
                    type={showPassword ? "text" : "password"}
                    name="password"
                    placeholder="********"
                    value={formData.password}
                    onChange={handleChange}
                    required
                  />
                  <button type="button" className="c-pass-toggle a11y-reset-btn" onClick={() => setShowPassword(!showPassword)} aria-label={showPassword ? L("Hide password") : L("Show password")} aria-pressed={showPassword}>
                    {showPassword ? <EyeIcon /> : <EyeOffIcon />}
                  </button>
                </div>
              </div>

              <div className="c-input-group">
                <label>{L("Confirm Password")}</label>
                <div className="c-pass-wrap">
                  <input
                    type={showConfirmPassword ? "text" : "password"}
                    name="confirmPassword"
                    placeholder="********"
                    value={formData.confirmPassword}
                    onChange={handleChange}
                    required
                  />
                  <button type="button" className="c-pass-toggle a11y-reset-btn" onClick={() => setShowConfirmPassword(!showConfirmPassword)} aria-label={showConfirmPassword ? L("Hide password") : L("Show password")} aria-pressed={showConfirmPassword}>
                    {showConfirmPassword ? <EyeIcon /> : <EyeOffIcon />}
                  </button>
                </div>
              </div>

              <div className="c-notice-box">
                <span className="c-notice-icon"><LockIcon /></span>
                <p>{L("You'll be able to add more team members later.")}<br />{L("This account will be the primary admin for your company.")}</p>
              </div>

              <div className="c-actions">
                <button type="button" className="c-btn-back" onClick={onBack}>
                  {L("← Back")}
                </button>
                <button type="submit" className="c-btn-next">
                  {L("Next →")}
                </button>
              </div>

              <div className="c-login-text">
                {L("Already Have a company account?")}{" "}<button type="button" className="a11y-reset-btn" onClick={onNavigateToLogin} style={{ color: '#3b82f6', cursor: 'pointer', fontWeight: '600' }}>{L("log in")}</button>
              </div>
            </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CompanyStep1;