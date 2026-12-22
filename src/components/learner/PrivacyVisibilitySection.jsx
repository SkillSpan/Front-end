import { useEffect, useMemo, useState } from "react";
import { useI18n } from "../../i18n/useI18n";
import {
  getTalentVisibility,
  localizedText,
  patchTalentVisibility,
  visibleSectionsPayload,
} from "./talentPrivacyApi";

export default function PrivacyVisibilitySection() {
  const { t, lang } = useI18n();
  const [status, setStatus] = useState("loading");
  const [error, setError] = useState("");
  const [saved, setSaved] = useState("");
  const [busy, setBusy] = useState("");
  const [data, setData] = useState(null);
  const [visibleIds, setVisibleIds] = useState([]);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const apply = (next) => {
    setData(next);
    setVisibleIds(next.visibleSectionIds);
  };

  const load = async ({ showLoading } = { showLoading: true }) => {
    if (showLoading) setStatus("loading");
    setError("");
    try {
      apply(await getTalentVisibility());
      setStatus("ready");
    } catch (err) {
      setError(err?.message || t("privacy.loadError"));
      setStatus("error");
    }
  };

  useEffect(() => {
    let alive = true;
    getTalentVisibility()
      .then((next) => {
        if (!alive) return;
        apply(next);
        setStatus("ready");
      })
      .catch((err) => {
        if (!alive) return;
        setError(err?.message || t("privacy.loadError"));
        setStatus("error");
      });
    return () => { alive = false; };
  }, [t]);

  const dirtySections = useMemo(() => {
    if (!data) return false;
    const current = [...data.visibleSectionIds].sort().join("|");
    const next = [...visibleIds].sort().join("|");
    return current !== next;
  }, [data, visibleIds]);

  const saveVisibility = async (body, busyKey) => {
    setBusy(busyKey);
    setError("");
    setSaved("");
    try {
      await patchTalentVisibility(body);
      apply(await getTalentVisibility());
      setConfirmOpen(false);
      setSaved(t("privacy.saved"));
    } catch (err) {
      if (data) setVisibleIds(data.visibleSectionIds);
      setError(err?.message || t("privacy.saveError"));
    } finally {
      setBusy("");
    }
  };

  const onToggleVisible = () => {
    if (!data || busy) return;
    if (data.companyVisible) {
      saveVisibility({ company_visible: false }, "visibility");
      return;
    }
    setConfirmOpen(true);
  };

  const visibleOnBody = (sectionIds) => {
    const body = {
      company_visible: true,
      consent_given: true,
      visible_sections: visibleSectionsPayload(sectionIds),
    };
    const version = data?.currentConsentVersion || data?.consentVersion;
    if (version) body.consent_version = version;
    return body;
  };

  const selectedSections = () => visibleSectionsPayload(visibleIds);

  const requireSections = () => {
    if (selectedSections().length) return true;
    setSaved("");
    setError(t("privacy.sectionsRequired"));
    return false;
  };

  const confirmEnable = () => {
    if (!requireSections()) return;
    saveVisibility(visibleOnBody(visibleIds), "consent");
  };

  const saveSections = () => {
    if (!data) return;
    if (!data.companyVisible) {
      setError("");
      setSaved(t("privacy.sectionsNeedVisibility"));
      return;
    }
    if (!requireSections()) return;
    saveVisibility(visibleOnBody(visibleIds), "sections");
  };

  const toggleSection = (id) => {
    setVisibleIds((prev) => (prev.includes(id) ? prev.filter((row) => row !== id) : [...prev, id]));
  };

  return (
    <section className="ps-card">
      <div className="ps-section-head">
        <h3 className="ps-section-title">{t("privacy.title")}</h3>
        <p className="ps-hint">{t("privacy.hint")}</p>
      </div>

      {status === "loading" && <p className="ps-hint">{t("privacy.loading")}</p>}

      {status === "error" && (
        <>
          <div className="ps-banner ps-banner--err" role="alert">{error || t("privacy.loadError")}</div>
          <button type="button" className="ps-btn ps-btn--ghost" onClick={load}>{t("privacy.retry")}</button>
        </>
      )}

      {status === "ready" && data && (
        <>
          {error && <div className="ps-banner ps-banner--err" role="alert">{error}</div>}
          {saved && <div className="ps-banner ps-banner--ok" role="status">{saved}</div>}

          <div className="ps-toggle-row">
            <div>
              <p className="ps-value">{t("privacy.companyVisible")}</p>
              <p className="ps-hint">{t("privacy.companyVisibleHint")}</p>
            </div>
            <button
              type="button"
              className={`ps-toggle${data.companyVisible ? " is-on" : ""}`}
              role="switch"
              aria-checked={data.companyVisible}
              aria-label={t("privacy.companyVisible")}
              disabled={Boolean(busy)}
              onClick={onToggleVisible}
            >
              <span className="ps-toggle-knob" />
            </button>
          </div>

          {confirmOpen && (
            <div className="ps-consent" role="dialog" aria-labelledby="privacy-consent-title">
              <h4 id="privacy-consent-title" className="ps-section-title">{t("privacy.consentTitle")}</h4>
              <p className="ps-consent-text">
                {localizedText(data.consentText, lang) || t("privacy.consentFallback")}
              </p>
              <div className="ps-actions">
                <button type="button" className="ps-btn ps-btn--ghost" onClick={() => setConfirmOpen(false)} disabled={Boolean(busy)}>
                  {t("privacy.consentCancel")}
                </button>
                <button type="button" className="ps-btn ps-btn--primary" onClick={confirmEnable} disabled={Boolean(busy)}>
                  {busy === "consent" ? t("privacy.saving") : t("privacy.consentConfirm")}
                </button>
              </div>
            </div>
          )}

          {data.availableSections.length > 0 && (
            <>
              <div className="ps-divider" />
              <h4 className="ps-section-title">{t("privacy.sections")}</h4>
              <p className="ps-hint">{t("privacy.sectionsHint")}</p>
              {!data.companyVisible && <p className="ps-hint">{t("privacy.sectionsNeedVisibility")}</p>}
              {data.companyVisible && <p className="ps-hint">{t("privacy.sectionsRequiredHint")}</p>}
              <ul className="ps-check-list">
                {data.availableSections.map((section) => (
                  <li key={section.id}>
                    <label className="ps-check">
                      <input
                        type="checkbox"
                        checked={visibleIds.includes(section.id)}
                        onChange={() => toggleSection(section.id)}
                        disabled={Boolean(busy)}
                      />
                      <span>{localizedText(section.labels, lang) || section.id}</span>
                    </label>
                  </li>
                ))}
              </ul>
              <div className="ps-actions">
                <button
                  type="button"
                  className="ps-btn ps-btn--primary"
                  onClick={saveSections}
                  disabled={!dirtySections || Boolean(busy)}
                >
                  {busy === "sections" ? t("privacy.saving") : t("privacy.saveSections")}
                </button>
              </div>
            </>
          )}
        </>
      )}
    </section>
  );
}
