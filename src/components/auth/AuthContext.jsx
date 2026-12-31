import { createContext, useContext, useEffect, useState } from 'react';
import { clearSession, getStoredUser, isAuthenticated, onSessionExpired } from '../../api';
import { clearAssessmentData } from '../assessment/assessmentStorage';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  // Restore the session from the secure cookie synchronously on first
  // render (lazy initializer) instead of in a useEffect - this is a plain
  // synchronous read, not a subscription to an external system, so there's
  // no need to render once without the user and then again with it.
  const [authUser, setAuthUser] = useState(() =>
    isAuthenticated() ? getStoredUser() : null
  );
  const [sessionExpired, setSessionExpired] = useState(false);

  useEffect(() => onSessionExpired(() => {
    setAuthUser(null);
    setSessionExpired(true);
  }), []);

  const login = (user) => {
    setSessionExpired(false);
    setAuthUser(user);
  };

  const logout = () => {
    clearSession();
    clearAssessmentData();
    setAuthUser(null);
    setSessionExpired(false);
  };

  const dismissSessionExpired = () => setSessionExpired(false);

  return (
    <AuthContext.Provider value={{ authUser, login, logout, sessionExpired, dismissSessionExpired }}>
      {children}
    </AuthContext.Provider>
  );
}

// This hook is tightly coupled to AuthProvider and used throughout auth flows.
export function useAuth() { // eslint-disable-line react-refresh/only-export-components
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within an AuthProvider');
  return ctx;
}
