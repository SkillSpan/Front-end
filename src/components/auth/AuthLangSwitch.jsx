import { useLocation } from 'react-router-dom';
import LangButton from './LangButton';
import './AuthLangSwitch.css';

// The sign-in, registration and password screens. The signed-in shells and the
// landing page have their own language buttons.
const AUTH_PATHS = /^\/(login|get-started|register|forgot-password|company\/(login|register|forgot-password))(\/|$)/;

export default function AuthLangSwitch() {
  const { pathname } = useLocation();
  // The assessment screens carry the button inside their own top bar.
  if (!AUTH_PATHS.test(pathname) || pathname.startsWith('/register/assessment')) return null;
  return <LangButton className="auth-lang" />;
}
