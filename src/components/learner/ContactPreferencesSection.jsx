import { useEffect, useState } from "react";
import { useI18n } from "../../i18n/useI18n";
import { getContactPreferences, patchContactPreferences } from "./talentPrivacyApi";

export default function ContactPreferencesSection() {
  const { t } = useI18n();
  const [status, setStatus] = useState("loading");
  const [error, setError] = useState("");
  const [saved, setSaved] = useState("");
  const [busy, setBusy] = useState(false);
  const [savedPrefs, setSavedPrefs] = useState(null);
  const [draft, setDraft] = useState({ invitationsAllowed: false, messagesAllowed: false });

  const apply = (next) => {
    setSavedPrefs(next);
    setDraft({ invitationsAllowed: next.invitationsAllowed, messagesAllowed: next.messagesAllowed });
  };

  const load = async () => {
    setStatus("loading");
    setError("");
    try {
      apply(await getContactPreferences());
      setStatus("ready");
    } catch (err) {
      setError(err?.message || t("contactPrefs.loadError"));
      setStatus("error");
    }
  };

  useEffect(() => {
    let alive = true;
    getContactPreferences()
      .then((next) => {
        if (!alive) return;
        apply(next);
        setStatus("ready");
      })
      .catch((err) => {
        if (!alive) return;
        setError(err?.message || t("contactPrefs.loadError"));
        setStatus("error");
      });
    return () => { alive = false; };
  }, [t]);

  const save = async (nextDraft) => {
    setBusy(true);
    setError("");
    setSaved("");
    setDraft(nextDraft);
    try {
      await patchContactPreferences({
        invitations_allowed: nextDraft.invitationsAllowed,
        messages_allowed: nextDraft.messagesAllowed,
      });
      apply(await getContactPreferences());
      setSaved(t("contactPrefs.saved"));
    } catch (err) {
      if (savedPrefs) apply(savedPrefs);
      setError(err?.message || t("contactPrefs.saveError"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="ps-card">
      <div className="ps-section-head">
        <h3 className="ps-section-title">{t("contactPrefs.title")}</h3>
        <p className="ps-hint">{t("contactPrefs.hint")}</p>
      </div>

      {status === "loading" && <p className="ps-hint">{t("contactPrefs.loading")}</p>}

      {status === "error" && (
        <>
          <div className="ps-banner ps-banner--err" role="alert">{error || t("contactPrefs.loadError")}</div>
          <button type="button" className="ps-btn ps-btn--ghost" onClick={load}>{t("contactPrefs.retry")}</button>
        </>
      )}

      {status === "ready" && (
        <>
          {error && <div className="ps-banner ps-banner--err" role="alert">{error}</div>}
          {saved && <div className="ps-banner ps-banner--ok" role="status">{saved}</div>}

          <div className="ps-toggle-row">
            <div>
              <p className="ps-value">{t("contactPrefs.invitations")}</p>
              <p className="ps-hint">{t("contactPrefs.invitationsHint")}</p>
            </div>
            <button
              type="button"
              className={`ps-toggle${draft.invitationsAllowed ? " is-on" : ""}`}
              role="switch"
              aria-checked={draft.invitationsAllowed}
              aria-label={t("contactPrefs.invitations")}
              disabled={busy}
              onClick={() => save({ ...draft, invitationsAllowed: !draft.invitationsAllowed })}
            >
              <span className="ps-toggle-knob" />
            </button>
          </div>

          <div className="ps-toggle-row">
            <div>
              <p className="ps-value">{t("contactPrefs.messages")}</p>
              <p className="ps-hint">{t("contactPrefs.messagesHint")}</p>
            </div>
            <button
              type="button"
              className={`ps-toggle${draft.messagesAllowed ? " is-on" : ""}`}
              role="switch"
              aria-checked={draft.messagesAllowed}
              aria-label={t("contactPrefs.messages")}
              disabled={busy}
              onClick={() => save({ ...draft, messagesAllowed: !draft.messagesAllowed })}
            >
              <span className="ps-toggle-knob" />
            </button>
          </div>
        </>
      )}
    </section>
  );
}
