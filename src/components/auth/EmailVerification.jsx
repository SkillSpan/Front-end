import { useState, useEffect } from 'react';
import './EmailVerification.css';
import { useI18n } from "../../i18n/useI18n";
import { L } from "../../i18n/useUiText";

const EmailVerification = ({ onContinueToSetup, onResendEmail }) => {
  useI18n(); // re-render when the language changes
  const [timer, setTimer] = useState(0);
  const [message, setMessage] = useState({ text: '', type: '' });

  const [resending, setResending] = useState(false);
  const canResend = timer === 0 && !resending;

  useEffect(() => {
    if (timer <= 0) return;
    const interval = setInterval(() => {
      setTimer((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(interval);
  }, [timer]);

  const handleResend = async () => {
    if (!canResend) return;
    setResending(true);
    setMessage({ text: '', type: '' });
    try {
      if (typeof onResendEmail !== 'function') throw new Error(L("Unable to resend the code. Please try again."));
      await onResendEmail();
      setTimer(60);
      setMessage({ text: L("A new verification code has been sent to your email."), type: 'success' });
    } catch (error) {
      setMessage({ text: error?.message || L("Unable to resend the code. Please try again."), type: 'error' });
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="register-wrapper">
      <div className="register-card">
        <div className="sidebar-left">
          <div className="sidebar-brand">SkillSpan</div>
          <div className="sidebar-content">
            <h2>
              {L("Start Your")}
              <br />
              {L("Career Journey")}
            </h2>
            <p className="sidebar-desc">
              {L("From education to your first opportunity in clear, verified steps")}
            </p>

            <ul className="features-list">
              <li>
                <span className="icon">
                  <img src="/image/2.png" alt={L("Readiness")} />
                </span>
                <span>{L("Assess your real readiness")}</span>
              </li>
              <li>
                <span className="icon">
                  <img src="/image/3.png" alt={L("Roadmap")} />
                </span>
                <span>{L("A roadmap built for you")}</span>
              </li>
              <li>
                <span className="icon">
                  <img src="/image/4.png" alt={L("Projects")} />
                </span>
                <span>{L("Real projects from companies")}</span>
              </li>
              <li>
                <span className="icon">
                  <img src="/image/5.png" alt={L("Record")} />
                </span>
                <span>{L("A verified professional record")}</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="form-right verification-container">
          <div className="email-icon-box" aria-hidden="true" />

          <h1 className="verification-title">{L("Check your email")}</h1>
          <p className="verification-desc">
            {L("We sent a verification code to your email address.")}
            <br />
            {L("Enter the code on the next screen to verify your account.")}
          </p>

          {message.text && (
            <div className={`status-banner ${message.type}`}>
              <span>{message.text}</span>
            </div>
          )}

          <button className="btn-continue-setup" onClick={onContinueToSetup}>
            {L("Enter Verification Code")}
          </button>

          <div className="resend-wrapper">
            {canResend ? (
              <p className="resend-text">
                {L("Didn't receive it?")}{' '}
                <button type="button" className="btn-resend-link" onClick={handleResend}>
                  {L("Resend code")}
                </button>
              </p>
            ) : (
              <p className="resend-text disabled">
                {resending ? L("Sending verification code…") : <>{L("Didn't receive it? Resend code in")}{" "}<span className="timer-count">{timer}s</span></>}
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default EmailVerification;