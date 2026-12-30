import { usePreferences } from '../../preferences/PreferencesContext';
import './LangButton.css';

/** Switches between Arabic and English; labelled with the language it switches to. */
export default function LangButton({ className = 'topbar-lang' }) {
  const { lang, setLang } = usePreferences();
  const next = lang === 'ar' ? 'en' : 'ar';
  return (
    <button type="button" className={className} lang={next} onClick={() => setLang(next)}>
      {next === 'ar' ? 'العربية' : 'English'}
    </button>
  );
}
