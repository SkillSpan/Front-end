import './CompanyRegister.css'
import { ShieldCheckIcon, CheckCircleBigIcon } from './CompanyIcons'
import { useI18n } from "../../i18n/useI18n";
import { L } from "../../i18n/useUiText";

function CompanyStep5({ onNavigateToLanding, onNavigateToLogin, email }) {
  useI18n(); // re-render when the language changes
  return (
    <div className="company-step5-container">
      <div className="company-step5-card">
        <div className="company-step5-sidebar">
          <div>
            <div className="company-step5-brand" aria-label={L("SkillSpan brand name")}>
              <span className="brand-wordmark"><span className="brand-skill">Skill</span><span className="brand-span">Span</span></span>
            </div>

            <ul className="company-step5-steps">
              <li className="company-step5-step-item completed">
                <span className="c-indicator">✓</span>{" "}{L("1. Account Details")}
              </li>
              <li className="company-step5-step-item completed">
                <span className="c-indicator">✓</span>{" "}{L("2. Company Information")}
              </li>
              <li className="company-step5-step-item completed">
                <span className="c-indicator">✓</span>{" "}{L("3. Verification & Documents")}
              </li>
              <li className="company-step5-step-item completed">
                <span className="c-indicator">✓</span>{" "}{L("4. Terms & Agreement")}
              </li>
              <li className="company-step5-step-item active">
                <span className="c-indicator"></span>{" "}{L("5. Confirmation Screen")}
              </li>
            </ul>
          </div>

          <div className="company-step5-sec-badge">
            <div className="sec-icon"><ShieldCheckIcon /></div>
            <div>
              <p className="sec-t">{L("Your information is secure")}</p>
              <p className="sec-d">{L("We protect your data and never share it with anyone.")}</p>
            </div>
          </div>
        </div>

        <div className="company-step5-form-sec">
          <div className="c-center-col c-center-col--narrow">
            <div className="company-step5-header">
              <h2>{L("Registration Submitted!")}</h2>
              <span className="c-step-badge">{L("Step 5")}</span>
            </div>

            <div className="company-step5-success">
              <div className="c5-check-badge">
                <CheckCircleBigIcon />
              </div>

              <h3 className="c5-thank-you">{L("Thank You!")}</h3>
              <p className="c5-thank-desc">
                {L("Your company registration has been submitted successfully.")}
              </p>

              <ul className="c5-info-list-plain">
                <li>
                  <p className="c5-info-title">{L("Check your email")}</p>
                  <p className="c5-info-desc">
                    {L("We have sent a verification link to")}{" "}<strong>{email || 'info@company.com'}</strong>{L(". Please verify your email address to activate your account.")}
                  </p>
                </li>

                <li>
                  <p className="c5-info-title">{L("Review in progress")}</p>
                  <p className="c5-info-desc">
                    {L("Our team will review your information and documents. This usually takes 1-2 business days.")}
                  </p>
                </li>

                <li>
                  <p className="c5-info-title">{L("We'll notify you")}</p>
                  <ul className="c5-info-sublist">
                    <li>{L("You will receive an email once your company account is approved and ready to use.")}</li>
                  </ul>
                </li>
              </ul>

              <button onClick={onNavigateToLanding} className="c5-btn-landing">
                {L("Go to Landing Page")}
              </button>

              <p className="c5-login-text">
                {L("Already Have a company account?")}{" "}<button type="button" className="c5-login-link a11y-reset-btn" onClick={onNavigateToLogin}>{L("log in")}</button>
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default CompanyStep5