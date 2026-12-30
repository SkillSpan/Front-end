import { ORGANIZATION_TYPES, COMPANY_INDUSTRIES, COMPANY_SIZES } from '../../config';
import { isValidUrl } from '../../utils/companyValidation';
import { useState } from 'react';
import './CompanyRegister.css'; // Shared company styles file
import { ShieldCheckIcon } from './CompanyIcons';
import { useI18n } from "../../i18n/useI18n";
import { L } from "../../i18n/useUiText";

const CompanyStep2 = ({ onNextSuccess, onBack, onNavigateToLogin, initialData }) => {
  useI18n(); // re-render when the language changes
  const [formData, setFormData] = useState({
    companyName: initialData?.companyName || '',
    organizationType: initialData?.organizationType || ORGANIZATION_TYPES[0].value,
    industry: initialData?.industry || 'Software & IT Services',
    companySize: initialData?.companySize || '11 - 50 employees',
    website: initialData?.website || '',
    companyDescription: initialData?.companyDescription || '',
    country: initialData?.country || '',
    city: initialData?.city || '',
    address: initialData?.address || '',
    postalCode: initialData?.postalCode || ''
  });

  const [error, setError] = useState('');

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleNext = (e) => {
    e.preventDefault();
    if (!formData.companyName || !formData.country || !formData.city || !formData.address) {
      setError(L("Please fill in all required fields."));
      return;
    }
    if (formData.website && !isValidUrl(formData.website)) {
      setError(L("Website must be a valid URL (e.g. https://example.com)."));
      return;
    }
    setError('');
    onNextSuccess(formData);
  };

  return (
    <div className="company-step1-container">
      <div className="company-step1-card">
        
        {/* Sidebar */}
        <div className="company-step1-sidebar">
          <div>
            <div className="company-step1-brand" aria-label={L("SkillSpan brand name")}>
              <span className="brand-wordmark"><span className="brand-skill">Skill</span><span className="brand-span">Span</span></span>
            </div>

            <ul className="company-step1-steps">
              <li className="company-step1-step-item completed">
                <span className="c-indicator">✓</span>
                <span>{L("1. Account Details")}</span>
              </li>
              <li className="company-step1-step-item active">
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

        {/* Form Section */}
        <div className="company-step1-form-sec">
          <div className="c-center-col">
            <div className="company-step1-header">
              <h2>{L("Start Your Corporate Journey")}</h2>
              <span className="c-step-badge">{L("Step 2")}</span>
            </div>

            <div className="company-step1-scroll">
            {error && <div className="c-form-error">{error}</div>}

            <form onSubmit={handleNext} className="company-step1-form" lang="en">
              <h3 className="c-section-title">{L("Company information")}</h3>

              <div className="c-grid-2">
                <div className="c-input-group">
                  <label>{L("Company Name")}</label>
                  <input
                    type="text"
                    name="companyName"
                    placeholder="TechNova Solutions"
                    value={formData.companyName}
                    onChange={handleChange}
                    required
                  />
                </div>

                <div className="c-input-group">
                  <label>{L("Company Type")}</label>
                  <select name="organizationType" value={formData.organizationType} onChange={handleChange}>
                    {ORGANIZATION_TYPES.map((type) => (
                      <option key={type.value} value={type.value}>{L(type.label)}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="c-grid-2">
                <div className="c-input-group">
                  <label>{L("Industry (Required)")}</label>
                  <select name="industry" value={formData.industry} onChange={handleChange}>
                    {COMPANY_INDUSTRIES.map((o) => (
                      <option key={o.value} value={o.value}>{L(o.label)}</option>
                    ))}
                  </select>
                </div>

                <div className="c-input-group">
                  <label>{L("Company Size")}</label>
                  <select name="companySize" value={formData.companySize} onChange={handleChange}>
                    {COMPANY_SIZES.map((o) => (
                      <option key={o.value} value={o.value}>{L(o.label)}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="c-grid-2">
                <div className="c-input-group">
                  <label>{L("Website (URL)")}</label>
                  <input
                    type="text"
                    name="website"
                    placeholder="https://technova.com"
                    value={formData.website}
                    onChange={handleChange}
                  />
                </div>

                <div className="c-input-group">
                  <label>{L("Company Description")}</label>
                  <textarea
                    name="companyDescription"
                    placeholder={L("We build innovative software solutions that...")}
                    value={formData.companyDescription}
                    onChange={handleChange}
                    rows="2"
                  />
                </div>
              </div>

              <h3 className="c-section-title c-section-title-spaced">{L("Company Address")}</h3>

              <div className="c-grid-2">
                <div className="c-input-group">
                  <label>{L("Country")}</label>
                  <input
                    type="text"
                    name="country"
                    placeholder={L("Saudi Arabia")}
                    value={formData.country}
                    onChange={handleChange}
                    required
                  />
                </div>

                <div className="c-input-group">
                  <label>{L("City")}</label>
                  <input
                    type="text"
                    name="city"
                    placeholder={L("Riyadh")}
                    value={formData.city}
                    onChange={handleChange}
                    required
                  />
                </div>
              </div>

              <div className="c-grid-2">
                <div className="c-input-group">
                  <label>{L("Address")}</label>
                  <input
                    type="text"
                    name="address"
                    placeholder={L("King Fahd Road, Al Olaya")}
                    value={formData.address}
                    onChange={handleChange}
                    required
                  />
                </div>

                <div className="c-input-group">
                  <label>{L("Postal Code")}</label>
                  <input
                    type="text"
                    name="postalCode"
                    placeholder="12211"
                    value={formData.postalCode}
                    onChange={handleChange}
                  />
                </div>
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
                {L("Already Have a company account?")}{" "}<button type="button" className="c-login-link a11y-reset-btn" onClick={onNavigateToLogin}>{L("log in")}</button>
              </div>
            </form>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
};

export default CompanyStep2;