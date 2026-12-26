import { useRef, useState } from "react";
import { useI18n } from "../../i18n/useI18n";
import { newReportKey, REPORT_CATEGORIES, submitRecommendationReport } from "./recommendationsApi";

/** US-REC-03 Scenario 4: report a recommendation as unsafe, irrelevant, or unfair. */
export default function RecommendationReportDialog({ item, onClose }) {
  const { t } = useI18n();
  const [category, setCategory] = useState("");
  const [comment, setComment] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [received, setReceived] = useState(null);
  const attempt = useRef({ content: "", key: "" });

  const submit = async (event) => {
    event.preventDefault();
    if (!category || busy) return;
    // Sending the same report again after a failure reuses its key; an edited one is a new report.
    const content = `${category}:${comment.trim()}`;
    if (attempt.current.content !== content) attempt.current = { content, key: newReportKey() };
    setBusy(true);
    setError("");
    try {
      setReceived(await submitRecommendationReport(item, { category, comment, key: attempt.current.key }));
    } catch (err) {
      setError(err?.message || t("rec.reportError"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="rec-dialog" role="dialog" aria-modal="true" aria-labelledby="rec-report-title">
      <form className="rec-dialog-card" onSubmit={submit}>
        <h2 id="rec-report-title">{t("rec.reportTitle")}</h2>
        <p>{item.title || t("rec.untitled")}</p>
        {received ? (
          <>
            <div className="rec-banner rec-banner--info" role="status">
              {t("rec.reportReceived")}
              {received.id != null ? ` ${t("rec.reportReference", { id: received.id })}` : ""}
            </div>
            <div className="rec-actions">
              <button type="button" className="rec-btn rec-btn--primary" onClick={onClose}>{t("rec.close")}</button>
            </div>
          </>
        ) : (
          <>
            {error && <div className="rec-banner rec-banner--err" role="alert">{error}</div>}
            <fieldset className="rec-report-options">
              <legend>{t("rec.reportCategory")}</legend>
              {REPORT_CATEGORIES.map((value) => (
                <label key={value}>
                  <input type="radio" name="rec-report-category" value={value} checked={category === value} onChange={() => setCategory(value)} />
                  {t(`rec.reportCategory.${value}`)}
                </label>
              ))}
            </fieldset>
            <label className="rec-reason-label">
              {t("rec.reportComment")}
              <textarea value={comment} onChange={(event) => setComment(event.target.value)} />
            </label>
            <div className="rec-actions">
              <button type="button" className="rec-btn" disabled={busy} onClick={onClose}>{t("rec.cancel")}</button>
              <button type="submit" className="rec-btn rec-btn--primary" disabled={!category || busy}>
                {busy ? t("rec.reportSending") : t("rec.reportSend")}
              </button>
            </div>
          </>
        )}
      </form>
    </div>
  );
}
