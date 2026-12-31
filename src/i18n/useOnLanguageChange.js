import { useEffect, useRef } from "react";
import { usePreferences } from "../preferences/PreferencesContext";

/**
 * Runs `callback` when the UI language changes (not on mount), so a screen can
 * ask the server again for its read-only data. Only ever pass GET loaders, and
 * keep the user's drafts: nothing is remounted and nothing is re-submitted.
 */
export function useOnLanguageChange(callback) {
  const { lang } = usePreferences();
  const latest = useRef(callback);
  useEffect(() => {
    latest.current = callback;
  });
  const last = useRef(lang);
  useEffect(() => {
    if (last.current === lang) return;
    last.current = lang;
    latest.current(lang);
  }, [lang]);
}
