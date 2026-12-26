// useLoginLockout.js
// US-REL-01 AC-02: what the login screens show when the API answers 429.
//
// Docs (POST /auth/login): after 5 failed attempts the caller is locked out
// for 5 minutes, "HTTP 429 with Retry-After", and the route is throttled to 20
// requests per minute. The 429 body has no published schema, so its text is
// not shown. The wait comes only from `Retry-After` (seconds, read by api.js
// into `err.retryAfter`). Nothing here assumes "5 minutes":
//   - header present → message + submit disabled with a countdown until it ends;
//   - header absent  → message only, submit stays enabled (no timer invented).
// A login is never retried automatically.
import { useEffect, useRef, useState } from 'react';
import { currentLocale } from '../../cache/queryCache';

const COPY = {
  en: {
    message: 'Too many sign-in attempts. Please wait before you try again.',
    retryIn: (time) => `Try again in ${time}`,
  },
  ar: {
    message: 'محاولات تسجيل دخول كثيرة. انتظر قليلاً قبل أن تحاول مرة أخرى.',
    retryIn: (time) => `حاول مرة أخرى بعد ${time}`,
  },
};

/** m:ss, e.g. 299 → "4:59". */
export function formatWait(seconds) {
  const total = Math.max(0, Math.floor(Number(seconds) || 0));
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
}

export function isLoginLockout(err) {
  return err?.status === 429;
}

export function useLoginLockout() {
  const deadline = useRef(0);
  const [notice, setNotice] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const locked = secondsLeft > 0;

  useEffect(() => {
    if (!locked) return undefined;
    // Re-read the clock on each tick so a throttled background tab still ends
    // the lock on time.
    const id = setInterval(() => {
      const left = Math.max(0, Math.ceil((deadline.current - Date.now()) / 1000));
      setSecondsLeft(left);
      if (left === 0) setNotice(false);
    }, 500);
    return () => clearInterval(id);
  }, [locked]);

  /** Call with the error of a failed login. Returns true when it was a 429. */
  const start = (err) => {
    if (!isLoginLockout(err)) return false;
    const wait = Number.isInteger(err.retryAfter) && err.retryAfter > 0 ? err.retryAfter : 0;
    deadline.current = Date.now() + wait * 1000;
    setSecondsLeft(wait);
    setNotice(true);
    return true;
  };

  /** Hide a lockout notice that has no timer (e.g. the user edits the form). */
  const dismiss = () => {
    if (!locked) setNotice(false);
  };

  const copy = COPY[currentLocale()] || COPY.en;
  return {
    locked,
    secondsLeft,
    message: notice ? copy.message : '',
    buttonLabel: locked ? copy.retryIn(formatWait(secondsLeft)) : '',
    start,
    dismiss,
  };
}
