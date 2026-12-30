import { useState } from 'react'
import './CompanyRegister.css'
import { ShieldCheckIcon, FileDocIcon, InfoIcon } from './CompanyIcons'
import { COMPANY_DOCUMENT_MIME_TYPES, COMPANY_DOCUMENT_MAX_BYTES, COMPANY_DOCUMENT_MAX_MB } from '../../config'
import { useI18n } from "../../i18n/useI18n";
import { L } from "../../i18n/useUiText";

function CompanyStep3({ onNextSuccess, onBack, onNavigateToLogin, initialData }) {
  useI18n(); // re-render when the language changes
  const [uploadedFile, setUploadedFile] = useState(initialData?.proofFile || null)
  const [optionalFile, setOptionalFile] = useState(initialData?.additionalFile || initialData?.additionalDoc || null)
  const [fileError, setFileError] = useState('')

  // Shared with the Organization Profile documents card (src/config.js).
  const ALLOWED_TYPES = COMPANY_DOCUMENT_MIME_TYPES
  const MAX_SIZE = COMPANY_DOCUMENT_MAX_BYTES

  const validateFile = (file) => {
    if (!ALLOWED_TYPES.includes(file.type)) {
      return L("Only PDF, PNG, JPG, and JPEG files are allowed.")
    }
    if (file.size > MAX_SIZE) {
      return L("File size must be {a}MB or less.", { a: COMPANY_DOCUMENT_MAX_MB })
    }
    return ''
  }

  const handleFileChange = (e) => {
    setFileError('')
    if (e.target.files[0]) {
      const err = validateFile(e.target.files[0])
      if (err) {
        setFileError(err)
        setUploadedFile(null)
        e.target.value = ''
        return
      }
      setUploadedFile(e.target.files[0])
    }
  }

  const handleOptionalFileChange = (e) => {
    setFileError('')
    if (e.target.files[0]) {
      const err = validateFile(e.target.files[0])
      if (err) {
        setFileError(err)
        setOptionalFile(null)
        e.target.value = ''
        return
      }
      setOptionalFile(e.target.files[0])
    }
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    if (uploadedFile && onNextSuccess) {
      onNextSuccess({
        proofFile: uploadedFile,
        additionalFile: optionalFile
      })
    }
  }

  return (
    <div className="company-step3-container">
      <div className="company-step3-card">
        <div className="company-step3-sidebar">
          <div>
            <div className="company-step3-brand" aria-label={L("SkillSpan brand name")}>
              <span className="brand-wordmark"><span className="brand-skill">Skill</span><span className="brand-span">Span</span></span>
            </div>

            <ul className="company-step3-steps">
              <li className="company-step3-step-item completed">
                <span className="c-indicator">✓</span>{" "}{L("1. Account Details")}
              </li>
              <li className="company-step3-step-item completed">
                <span className="c-indicator">✓</span>{" "}{L("2. Company Information")}
              </li>
              <li className="company-step3-step-item active">
                <span className="c-indicator"></span>{" "}{L("3. Verification & Documents")}
              </li>
              <li className="company-step3-step-item">
                <span className="c-indicator"></span>{" "}{L("4. Terms & Agreement")}
              </li>
              <li className="company-step3-step-item">
                <span className="c-indicator"></span>{" "}{L("5. Confirmation Screen")}
              </li>
            </ul>
          </div>

          <div className="company-step3-sec-badge">
            <div className="sec-icon"><ShieldCheckIcon /></div>
            <div>
              <p className="sec-t">{L("Your information is secure")}</p>
              <p className="sec-d">{L("We protect your data and never share it with anyone.")}</p>
            </div>
          </div>
        </div>

        <div className="company-step3-form-sec">
          <div className="c-center-col">
            <div className="company-step3-header">
              <h2>{L("Start Your Corporate Journey")}</h2>
              <span className="c-step-badge">{L("Step 3")}</span>
            </div>

            <div className="company-step1-scroll">
            <form onSubmit={handleSubmit} className="company-step1-form">
              <div className="c-input-group">
                <label className="c-verify-title">{L("Verify Your Company")}</label>
                <p className="c-verify-sub">
                  {L("Please upload the required documents to verify your company.")}
                </p>

                <label className="c-upload-label">
                  {L("Business Registration Document")}{" "}<span className="c-required">{L("(Required)")}</span>
                </label>

                <div className={`c-upload-box ${uploadedFile ? 'has-file' : ''}`}>
                  <input
                    type="file"
                    accept=".pdf,.png,.jpg,.jpeg"
                    onChange={handleFileChange}
                    className="c-upload-input"
                  />
                  <div className="c-upload-row">
                    <div className="c-upload-icon"><FileDocIcon /></div>
                    <div className="c-upload-copy">
                      <div className="c-upload-title">{L("Upload Company Registration or Trade License")}</div>
                      <div className="c-upload-hint">{L("PDF, PNG, JPG (Max 5MB)")}</div>
                    </div>
                  </div>

                  {uploadedFile && (
                    <div className="c-upload-selected">
                      <span>{uploadedFile.name}</span>
                      <span className="c-upload-selected-tag">{L("Selected")}</span>
                    </div>
                  )}
                </div>
              </div>

              <div className="c-input-group c-input-group-spaced">
                <label className="c-upload-label">
                  {L("Additional Document")}{" "}<span className="c-optional">{L("(Optional)")}</span>
                </label>

                <div className={`c-upload-box ${optionalFile ? 'has-file' : ''}`}>
                  <input
                    type="file"
                    accept=".pdf,.png,.jpg,.jpeg"
                    onChange={handleOptionalFileChange}
                    className="c-upload-input"
                  />
                  <div className="c-upload-row">
                    <div className="c-upload-icon"><FileDocIcon /></div>
                    <div className="c-upload-copy">
                      <div className="c-upload-title">{L("Upload Company Registration or Trade License")}</div>
                      <div className="c-upload-hint">{L("PDF, PNG, JPG (Max 5MB)")}</div>
                    </div>
                  </div>

                  {optionalFile && (
                    <div className="c-upload-selected">
                      <span>{optionalFile.name}</span>
                      <span className="c-upload-selected-tag">{L("Selected")}</span>
                    </div>
                  )}
                </div>
              </div>

              {fileError && (
                <div className="c-form-error c-form-error-icon">
                  <InfoIcon size={16} /> {fileError}
                </div>
              )}

              <div className="c-actions">
                <button type="button" className="c-btn-back" onClick={onBack}>
                  {L("← Back")}
                </button>
                <button
                  type="submit"
                  className="c-btn-next"
                  disabled={!uploadedFile}
                >
                  {L("Next →")}
                </button>
              </div>

              <div className="c-login-text">
                {L("Already Have a company account?")}{" "}<button type="button" onClick={onNavigateToLogin} className="c-login-link a11y-reset-btn">{L("log in")}</button>
              </div>
            </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default CompanyStep3