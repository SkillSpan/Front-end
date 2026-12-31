import React, { useState, useRef, useEffect } from 'react';
import { verifyOtp, resendOtp } from '../../api';
import SuccessCheck from '../common/SuccessCheck';
import './OtpVerification.css';
import { useI18n } from "../../i18n/useI18n";
import { L } from "../../i18n/useUiText";

// Note: both pages that call this component (RegisterWizard.jsx and
// CompanyWizard.jsx) pass the email as `userEmail`, not `email`. Before
// this fix, the component read only `email`, so the field was always empty.
// That forced users to type their email manually, and a typo sent the code
// to the wrong address. The fix reads `userEmail` and keeps `email` as a fallback
// for future callers.
const OtpVerification = ({ userEmail, email: legacyEmail, onVerifySuccess, onBack, onContinueToLogin, initialResendTimer = 60 }) => {
  useI18n(); // re-render when the language changes
  const confirmedEmail = userEmail || legacyEmail || '';
  const [emailInput, setEmailInput] = useState(confirmedEmail);
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [timeLeft, setTimeLeft] = useState(600);
  const [resendTimer, setResendTimer] = useState(initialResendTimer);
  const [isResendState, setIsResendState] = useState(false);
  const [isVerified, setIsVerified] = useState(false);
  const [error, setError] = useState('');
  const [isVerifying, setIsVerifying] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const inputRefs = useRef([]);

  // Update the field automatically if the email arrives after the first render
  useEffect(() => {
    if (confirmedEmail) setEmailInput(confirmedEmail);
  }, [confirmedEmail]);

  useEffect(() => {
    let timer = null;
    if (timeLeft > 0 || resendTimer > 0) {
      timer = setInterval(() => {
        if (timeLeft > 0) setTimeLeft((prev) => prev - 1);
        if (resendTimer > 0) setResendTimer((prev) => prev - 1);
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [timeLeft, resendTimer]);

  // s***t@example.com - shows enough to recognise the address without exposing it
  const maskEmail = (value) => {
    const [local = '', domain = ''] = String(value).split('@');
    if (!domain) return value;
    if (local.length <= 2) return `${local[0] || ''}***@${domain}`;
    return `${local[0]}***${local[local.length - 1]}@${domain}`;
  };

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  // Writes a run of digits into the boxes starting at `start`, so a pasted (or
  // auto-filled) code lands across all six instead of in the first one.
  const applyDigits = (raw, start = 0) => {
    const digits = String(raw).replace(/\D/g, '');
    if (!digits) return;
    const next = [...otp];
    let index = start;
    for (const digit of digits) {
      if (index > 5) break;
      next[index] = digit;
      index += 1;
    }
    setOtp(next);
    if (error) setError('');
    inputRefs.current[Math.min(index, 5)]?.focus();
  };

  const handleChange = (value, index) => {
    if (!/^\d*$/.test(value)) return;
    // Autofill / a code typed into one box arrives as several characters.
    if (value.length > 1) {
      applyDigits(value, index);
      return;
    }

    const newOtp = [...otp];
    newOtp[index] = value;
    setOtp(newOtp);
    if (error) setError('');

    if (value && index < 5) {
      inputRefs.current[index + 1].focus();
    }
  };

  const handlePaste = (event) => {
    const text = (event.clipboardData || window.clipboardData)?.getData('text') ?? '';
    if (!/\d/.test(text)) return;
    event.preventDefault();
    applyDigits(text, 0);
  };

  const handleKeyDown = (e, index) => {
    if (e.key === 'Backspace' && !otp[index] && index > 0) {
      inputRefs.current[index - 1].focus();
    }
  };

  const handleResendClick = async () => {
    if (!emailInput || !emailInput.includes('@')) {
      setError(L("Please enter a valid email address first."));
      return;
    }

    setIsResending(true);
    setError('');
    try {
      await resendOtp(emailInput);
      setIsResendState(true);
      setResendTimer(60);
      setTimeLeft(582);
      setOtp(['', '', '', '', '', '']);
      inputRefs.current[0]?.focus();
    } catch (err) {
      setError(err.message || L("Failed to resend the code. Please try again."));
    } finally {
      setIsResending(false);
    }
  };

  const handleVerify = async (e) => {
    e.preventDefault();
    const enteredCode = otp.join('');

    if (!emailInput || !emailInput.includes('@')) {
      setError(L("Please enter a valid email address."));
      return;
    }

    if (enteredCode.length < 6) {
      setError(L("Please enter the complete 6-digit verification code."));
      return;
    }

    setError('');
    setIsVerifying(true);

    try {
      await verifyOtp(emailInput, enteredCode);
      setIsVerified(true);
    } catch (err) {
      setError(err.message || L("The verification code is invalid or has expired."));
    } finally {
      setIsVerifying(false);
    }
  };

  if (isVerified) {
    return (
      <div className="register-wrapper">
        <div className="register-card">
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

          <div className="form-right verified-container">
            <SuccessCheck size={64} label={L("Email verified")} />

            <h1 className="verified-heading ss-fade-up">{L("Email verified!")}</h1>
            <p className="verified-desc ss-fade-up-2">
              {L("Your email has been successfully verified.")}<br />
              {L("You can now access your account.")}
            </p>

            <button
              type="button"
              className="btn-continue ss-fade-up-3"
              onClick={() => {
                if (typeof onContinueToLogin === 'function') {
                  onContinueToLogin();
                } else if (typeof onVerifySuccess === 'function') {
                  onVerifySuccess(otp.join(''));
                }
              }}
            >
              {L("Continue to login")}
            </button>

            <div className="verified-footer-link">
              <button type="button" className="landing-link-btn" onClick={onBack}>
                {L("Back to landing page")}
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="register-wrapper">
      <div className="register-card">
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

        <div className="form-right otp-container">
          <div className="email-icon-box" aria-hidden="true" />

          <h1 className="otp-heading">{L("Verify Your Identity")}</h1>

          <form onSubmit={handleVerify} className="otp-form-content">

            {confirmedEmail ? (
              <p className="otp-email-confirm">
                {L("We've sent a 6-digit verification code to")}{' '}
                <strong>{maskEmail(confirmedEmail)}</strong>{L(". Please enter it below to proceed.")}
              </p>
            ) : (
              <div className="otp-email-fallback">
                <label htmlFor="otp-email-input">{L("Email Address")}</label>
                <input
                  id="otp-email-input"
                  type="email"
                  value={emailInput}
                  onChange={(e) => setEmailInput(e.target.value)}
                  placeholder={L("Enter your email address")}
                />
              </div>
            )}

            <div className="otp-inputs-row" onPaste={handlePaste}>
              {otp.map((digit, index) => (
                <input
                  key={index}
                  ref={(el) => (inputRefs.current[index] = el)}
                  type="text"
                  inputMode="numeric"
                  autoComplete={index === 0 ? 'one-time-code' : 'off'}
                  maxLength="1"
                  value={digit}
                  onChange={(e) => handleChange(e.target.value, index)}
                  onKeyDown={(e) => handleKeyDown(e, index)}
                  aria-label={L("Digit {a} of 6", { a: index + 1 })}
                  className={`otp-box ${error ? 'otp-box-error' : ''}`}
                />
              ))}
            </div>

            <div className="timer-info">
              <span className="timer-dot"></span>
              <span>{L("Code expires in")}{" "}<strong className="timer-highlight">{formatTime(timeLeft)}</strong></span>
            </div>

            <button type="submit" className="btn-verify-code" disabled={isVerifying}>
              {isVerifying ? L("Verifying...") : L("Verify code")}
            </button>

            {error && <div className="elegant-error-msg">{error}</div>}

            {isResendState && resendTimer > 0 ? (
              <div className="resend-info-box">
                <div className="resend-icon-text">
                  <svg
                    className="repeat-svg"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <polyline points="23 4 23 10 17 10" />
                    <polyline points="1 20 1 14 7 14" />
                    <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15" />
                  </svg>
                  <div className="resend-text-content">
                    <p className="resend-title">{L("Didn't get the code?")}</p>
                    <p className="resend-desc">{L("You can request a new code after the countdown")}</p>
                    <p className="resend-countdown">
                      {L("Resend code in")}{" "}<strong>{formatTime(resendTimer)}</strong>
                    </p>
                  </div>
                </div>
              </div>
            ) : (
              <div className="otp-footer-links">
                {resendTimer > 0 ? (
                  <p>{L("Didn't get the code? Resend in")}{" "}{resendTimer}s</p>
                ) : (
                  <p>
                    {L("Didn't get the code?")}{' '}
                    <button type="button"
                      className="resend-action a11y-reset-btn"
                      onClick={isResending ? undefined : handleResendClick}
                      style={{ cursor: isResending ? 'default' : 'pointer', opacity: isResending ? 0.6 : 1 }}
                    >
                      {isResending ? L("Sending...") : L("Resend code")}
                    </button>
                  </p>
                )}
              </div>
            )}

            <div className="otp-footer-links" style={{ marginTop: '12px' }}>
              <button type="button" className="edit-email-btn" onClick={onBack}>
                {L("Back")}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default OtpVerification;