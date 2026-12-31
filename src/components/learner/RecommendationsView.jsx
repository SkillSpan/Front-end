import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useI18n } from "../../i18n/useI18n";
import { getTextDirection, getTextLanguage } from "../../utils/textDirection";
import { safeExternalUrl } from "../../utils/safeUrl";
import ProjectDetailsView from "./ProjectDetailsView";
import RecommendationReportDialog from "./RecommendationReportDialog";
import {
  getHiddenRecommendations,
  getRecommendationExplanation,
  getSavedRecommendations,
  getTypedRecommendations,
  isActionable,
  newEventAttempt,
  RECOMMENDATION_LISTS,
  sendRecommendationEvent,
} from "./recommendationsApi";
import "./recommendations.css";

const SCORE_KEYS = {
  skill_match: "rec.score.skillMatch",
  career_relevance: "rec.score.careerRelevance",
  interest_match: "rec.score.interestMatch",
  level_fit: "rec.score.levelFit",
  availability_fit: "rec.score.availabilityFit",
};

function formatWhen(iso, lang) {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString(lang === "ar" ? "ar" : "en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function scoreLabel(key, t) {
  return SCORE_KEYS[key] ? t(SCORE_KEYS[key]) : key.replace(/_/g, " ");
}

function scoreBarPct(score) {
  if (score == null) return 0;
  const n = Number(score);
  if (!Number.isFinite(n)) return 0;
  const unit = n >= 0 && n <= 1 ? n * 100 : n;
  return Math.max(0, Math.min(100, unit));
}

function gapLabel(gap) {
  if (typeof gap === "string") return gap;
  if (!gap || typeof gap !== "object") return "";
  const name = gap.skill_name || gap.name || "";
  const learner = gap.learner_level;
  const required = gap.required_level;
  if (name && learner != null && required != null) return `${name}: ${learner} / ${required}`;
  return name || "";
}

function listText(value) {
  if (typeof value === "string") return value;
  if (!value || typeof value !== "object") return "";
  return value.title || value.skill_name || value.name || value.reason || value.text || "";
}

function ScoreList({ components, t }) {
  if (!components?.length) return null;
  return (
    <div className="rec-scores">
      {components.map((row) => {
        const pct = scoreBarPct(row.score);
        return (
          <div className="rec-score" key={row.key}>
            <span>{scoreLabel(row.key, t)}</span>
            <span className="rec-score-bar" aria-hidden="true"><span style={{ width: `${pct}%` }} /></span>
            <span>
              {row.score != null ? t("rec.scoreValue", { score: row.score }) : t("rec.scoreUnknown")}
              {row.weight != null ? ` · ${t("rec.weight", { weight: row.weight })}` : ""}
              {row.contribution != null ? ` · ${t("rec.contribution", { contribution: row.contribution })}` : ""}
              {row.applicable === false ? ` · ${t("rec.notApplicable")}` : ""}
            </span>
          </div>
        );
      })}
    </div>
  );
}

export default function RecommendationsView({ onNavigate }) {
  const { t, lang } = useI18n();
  const navigate = useNavigate();
  const [type, setType] = useState("project");
  const [page, setPage] = useState(1);
  const [reload, setReload] = useState(0);
  const [settled, setSettled] = useState({
    key: "",
    status: "loading",
    error: "",
    result: { items: [], page: 1, lastPage: 1, limitingReasons: [], nextActions: [] },
  });
  const [openWhy, setOpenWhy] = useState(null);
  const [why, setWhy] = useState({ status: "idle", data: null, error: "" });
  const [projectId, setProjectId] = useState(null);
  const [busyId, setBusyId] = useState(null);
  const [feedbackError, setFeedbackError] = useState("");
  const [feedbackSent, setFeedbackSent] = useState(null);
  const [pending, setPending] = useState(null);
  const [reason, setReason] = useState("");
  const [reporting, setReporting] = useState(null);
  // Ratings the server confirmed on this visit, shown until the refetched list
  // carries them in `rating`.
  const [ratings, setRatings] = useState({});
  const attempts = useRef(new Map());
  const requestKey = `${type}:${page}:${reload}`;
  // After feedback the same list is refetched; keep its cards on screen meanwhile
  // so the page does not collapse and lose the scroll position.
  const refreshing = settled.key !== requestKey && settled.status === "ready" && settled.key.startsWith(`${type}:${page}:`);
  const current = settled.key === requestKey || refreshing;
  const status = current ? settled.status : "loading";
  const error = current ? settled.error : "";
  const result = current ? settled.result : { items: [], page: 1, lastPage: 1, limitingReasons: [], nextActions: [] };

  useEffect(() => {
    let alive = true;
    const key = `${type}:${page}:${reload}`;
    const request = type === "saved"
      ? getSavedRecommendations({ page, perPage: 15 })
      : type === "hidden"
        ? getHiddenRecommendations({ page, perPage: 15 })
        : getTypedRecommendations({ type, page, perPage: 15 });
    request
      .then((next) => {
        if (!alive) return;
        setSettled({
          key,
          status: next.items.length ? "ready" : "empty",
          error: "",
          result: next,
        });
      })
      .catch((err) => {
        if (!alive) return;
        setSettled({
          key,
          status: err?.status >= 500 || err?.status === 0 || err?.timeout ? "unavailable" : "error",
          error: err?.message || t("rec.loadError"),
          result: { items: [], page: 1, lastPage: 1, limitingReasons: [], nextActions: [] },
        });
      });
    return () => { alive = false; };
  }, [type, page, reload, t]);

  const openExplanation = async (item) => {
    if (!item?.id) return;
    setOpenWhy(item.id);
    setWhy({ status: "loading", data: null, error: "" });
    try {
      const data = await getRecommendationExplanation(item.id);
      setWhy({ status: "ready", data, error: "" });
    } catch (err) {
      setWhy({ status: "error", data: null, error: err?.message || t("rec.explainError") });
    }
  };

  const openItem = (item) => {
    if (!isActionable(item)) return;
    const itemType = item.type || (type === "saved" || type === "hidden" ? "" : type);
    if (itemType === "project") {
      if (item.projectId != null) setProjectId(item.projectId);
      return;
    }
    if (itemType === "role") {
      if (onNavigate) onNavigate("roles");
      else navigate("/career-roles");
      return;
    }
    if (itemType === "assessment") {
      if (onNavigate) onNavigate("skill-assessment");
      else navigate("/register/assessment");
      return;
    }
    const href = safeExternalUrl(item.actionUrl);
    if (href) window.open(href, "_blank", "noopener,noreferrer");
  };

  const canOpen = (item) => {
    if (!isActionable(item)) return false;
    const itemType = item.type || (type === "saved" || type === "hidden" ? "" : type);
    if (itemType === "project") return item.projectId != null;
    if (itemType === "role" || itemType === "assessment") return true;
    return Boolean(safeExternalUrl(item.actionUrl));
  };

  const sendFeedback = async (item, eventType, { reason: nextReason = "", rating } = {}) => {
    if (!item?.id || busyId) return;
    setBusyId(item.id);
    setFeedbackError("");
    setFeedbackSent(null);
    // A failed action keeps its attempt, so repeating it unchanged is a retry of the same event.
    const attemptKey = `${item.id}:${eventType}:${rating ?? nextReason.trim()}`;
    const attempt = attempts.current.get(attemptKey) || newEventAttempt(eventType);
    attempts.current.set(attemptKey, attempt);
    try {
      const response = await sendRecommendationEvent(item, eventType, { reason: nextReason, rating, attempt });
      attempts.current.delete(attemptKey);
      setPending(null);
      setReason("");
      if (eventType === "rating") {
        const confirmed = response?.data?.rating ?? rating;
        setRatings((all) => ({ ...all, [item.id]: confirmed }));
      }
      setFeedbackSent({ id: item.id, eventType });
      setReload((n) => n + 1);
    } catch (err) {
      setFeedbackError(err?.message || t("rec.feedbackError"));
    } finally {
      setBusyId(null);
    }
  };

  const items = useMemo(() => {
    return [...result.items].sort((a, b) => {
      if (a.rank == null && b.rank == null) return 0;
      if (a.rank == null) return 1;
      if (b.rank == null) return -1;
      return a.rank - b.rank;
    });
  }, [result.items]);

  if (projectId != null) {
    return <ProjectDetailsView projectId={projectId} onBack={() => setProjectId(null)} />;
  }

  return (
    <div className="rec-page">
      <header className="rec-head">
        <h1 className="rec-title">{t("rec.title")}</h1>
        <p className="rec-subtitle">{t("rec.subtitle")}</p>
      </header>

      <div className="rec-tabs" role="tablist" aria-label={t("rec.title")}>
        {RECOMMENDATION_LISTS.map((key) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={type === key}
            className={`rec-tab${type === key ? " is-active" : ""}`}
            onClick={() => { setType(key); setPage(1); setOpenWhy(null); setFeedbackError(""); setFeedbackSent(null); setPending(null); }}
          >
            {t(`rec.tab.${key}`)}
          </button>
        ))}
      </div>

      {feedbackError && !pending && <div className="rec-banner rec-banner--err" role="alert">{feedbackError}</div>}
      {(feedbackSent?.eventType === "hide" || feedbackSent?.eventType === "restore") && (
        <p className="rec-banner rec-banner--info" role="status">{feedbackSent.eventType === "hide" ? t("rec.hideDone") : t("rec.restoreDone")}</p>
      )}

      {status === "loading" && <p className="rec-banner rec-banner--info" role="status">{t("rec.loading")}</p>}

      {(status === "error" || status === "unavailable") && (
        <div className="rec-empty">
          <div className="rec-banner rec-banner--err" role="alert">
            {status === "unavailable" ? t("rec.unavailable") : (error || t("rec.loadError"))}
          </div>
          <button type="button" className="rec-btn" onClick={() => { setOpenWhy(null); setReload((n) => n + 1); }}>{t("rec.retry")}</button>
        </div>
      )}

      {status === "empty" && (
        <div className="rec-empty">
          <div className="rec-banner rec-banner--info" role="status">
            {type === "saved" ? t("rec.emptySaved") : type === "hidden" ? t("rec.emptyHidden") : t("rec.empty")}
          </div>
          {result.limitingReasons.length > 0 && (
            <div>
              <h2 className="rec-title" style={{ fontSize: 16 }}>{t("rec.limitingReasons")}</h2>
              <ul className="rec-limits">
                {result.limitingReasons.map((row) => <li key={row}>{row}</li>)}
              </ul>
            </div>
          )}
          {result.nextActions.length > 0 && (
            <div>
              <h2 className="rec-title" style={{ fontSize: 16 }}>{t("rec.nextActions")}</h2>
              <ul className="rec-limits">
                {result.nextActions.map((row) => <li key={row}>{row}</li>)}
              </ul>
              <button type="button" className="rec-btn rec-btn--primary" onClick={() => (onNavigate ? onNavigate("career-journey") : navigate("/career-journey"))}>
                {t("rec.openJourney")}
              </button>
            </div>
          )}
        </div>
      )}

      {status === "ready" && (
        <>
          <div className="rec-list">
            {items.map((item) => {
              const actionable = canOpen(item);
              const showRank = item.rank != null && item.eligible !== false;
              return (
                <article className="rec-card" key={item.id ?? `${item.title}-${item.rank}`}>
                  <div className="rec-card-head">
                    <div>
                      {showRank && <div className="rec-rank">{t("rec.rank", { rank: item.rank })}</div>}
                      <h2>{item.title || t("rec.untitled")}</h2>
                    </div>
                    {!actionable && <span className="rec-status">{t("rec.notActionable")}</span>}
                  </div>
                  {item.reason && (
                    <p className="rec-reason" dir={getTextDirection(item.reason)} lang={getTextLanguage(item.reason)}>{item.reason}</p>
                  )}
                  {item.limitingFactors.length > 0 && (
                    <ul className="rec-limits">
                      {item.limitingFactors.map((row) => <li key={row}>{row}</li>)}
                    </ul>
                  )}
                  <div className="rec-meta">
                    {item.resourceType && <span>{t("rec.resourceType", { value: item.resourceType })}</span>}
                    {item.level && <span>{t("rec.level", { value: item.level })}</span>}
                    {item.estimatedEffort && <span>{t("rec.effort", { value: item.estimatedEffort })}</span>}
                    {item.targetSkill && <span>{t("rec.targetSkill", { value: item.targetSkill })}</span>}
                    {item.assessmentType && <span>{t("rec.assessmentType", { value: item.assessmentType })}</span>}
                    {item.status && <span>{t("rec.status", { value: item.status })}</span>}
                    {item.saved === true && <span>{t("rec.saved")}</span>}
                    {item.algorithmVersion && <span>{t("rec.version", { value: item.algorithmVersion })}</span>}
                    {item.generatedAt && <span>{t("rec.generatedAt", { value: formatWhen(item.generatedAt, lang) })}</span>}
                  </div>
                  <ScoreList components={item.scoreComponents} t={t} />
                  {item.ratingOptions?.length > 0 && (
                    <div className="rec-rate" role="group" aria-label={t("rec.rate")}>
                      <span>{t("rec.rate")}</span>
                      {item.ratingOptions.map((value) => (
                        <button
                          key={value}
                          type="button"
                          className="rec-btn"
                          aria-pressed={(ratings[item.id] ?? item.rating) === value}
                          disabled={!item.id || busyId === item.id}
                          onClick={() => sendFeedback(item, "rating", { rating: value })}
                        >
                          {t("rec.rateValue", { value })}
                        </button>
                      ))}
                    </div>
                  )}
                  <div className="rec-actions">
                    <button type="button" className="rec-btn" onClick={() => openExplanation(item)}>{t("rec.why")}</button>
                    <button type="button" className="rec-btn rec-btn--primary" disabled={!actionable} onClick={() => openItem(item)}>
                      {t("rec.open")}
                    </button>
                    {type === "hidden" ? (
                      <button
                        type="button"
                        className="rec-btn"
                        disabled={!item.id || busyId === item.id}
                        onClick={() => sendFeedback(item, "restore")}
                      >
                        {t("rec.restore")}
                      </button>
                    ) : (
                      // "Not relevant" is left out until the API has an event for it (plan-US-REC-03 §4.5).
                      <>
                        <button
                          type="button"
                          className="rec-btn"
                          disabled={!item.id || item.saved === true || busyId === item.id}
                          onClick={() => sendFeedback(item, "save")}
                        >
                          {item.saved === true ? t("rec.saved") : t("rec.save")}
                        </button>
                        <button
                          type="button"
                          className="rec-btn"
                          disabled={!item.id || busyId === item.id}
                          onClick={() => { setPending({ item }); setReason(""); setFeedbackError(""); }}
                        >
                          {t("rec.hide")}
                        </button>
                      </>
                    )}
                    <button type="button" className="rec-btn" disabled={!item.id} onClick={() => setReporting(item)}>
                      {t("rec.report")}
                    </button>
                  </div>
                  {(feedbackSent?.eventType === "save" || feedbackSent?.eventType === "rating") && feedbackSent.id === item.id && (
                    <p className="rec-banner rec-banner--info rec-sent" role="status">{feedbackSent.eventType === "rating" ? t("rec.rateDone") : t("rec.feedbackSent")}</p>
                  )}
                  {openWhy === item.id && (
                    <div className="rec-panel">
                      {why.status === "loading" && <p role="status">{t("rec.explainLoading")}</p>}
                      {why.status === "error" && (
                        <>
                          <div className="rec-banner rec-banner--err" role="alert">{why.error}</div>
                          <button type="button" className="rec-btn" onClick={() => openExplanation(item)}>{t("rec.retry")}</button>
                        </>
                      )}
                      {why.status === "ready" && why.data && (
                        <>
                          {why.data.matchedSkills.length > 0 && (
                            <>
                              <h3>{t("rec.matchedSkills")}</h3>
                              <ul className="rec-gap">{why.data.matchedSkills.map((row) => <li key={listText(row) || String(row)}>{listText(row) || String(row)}</li>)}</ul>
                            </>
                          )}
                          {why.data.gaps.length > 0 && (
                            <>
                              <h3>{t("rec.gaps")}</h3>
                              <ul className="rec-gap">{why.data.gaps.map((row) => <li key={gapLabel(row) || String(row)}>{gapLabel(row)}</li>)}</ul>
                            </>
                          )}
                          {why.data.goalRelevance && (
                            <>
                              <h3>{t("rec.goalRelevance")}</h3>
                              <p>{typeof why.data.goalRelevance === "string" ? why.data.goalRelevance : JSON.stringify(why.data.goalRelevance)}</p>
                            </>
                          )}
                          {why.data.limitingFactors.length > 0 && (
                            <>
                              <h3>{t("rec.limitingFactors")}</h3>
                              <ul className="rec-gap">{why.data.limitingFactors.map((row) => <li key={row}>{row}</li>)}</ul>
                            </>
                          )}
                          {(type === "project" || item.type === "project") && why.data.unmetRequirements.length > 0 && (
                            <>
                              <h3>{t("rec.unmet")}</h3>
                              <ul className="rec-gap">{why.data.unmetRequirements.map((row) => <li key={listText(row) || String(row)}>{listText(row) || String(row)}</li>)}</ul>
                            </>
                          )}
                          {(type === "project" || item.type === "project") && (Array.isArray(why.data.expectedGrowth) ? why.data.expectedGrowth.length > 0 : Boolean(why.data.expectedGrowth)) && (
                            <>
                              <h3>{t("rec.growth")}</h3>
                              {Array.isArray(why.data.expectedGrowth)
                                ? <ul className="rec-gap">{why.data.expectedGrowth.map((row) => <li key={listText(row) || String(row)}>{listText(row) || String(row)}</li>)}</ul>
                                : <p>{JSON.stringify(why.data.expectedGrowth)}</p>}
                            </>
                          )}
                          <ScoreList components={why.data.scoreComponents} t={t} />
                          <div className="rec-meta">
                            {why.data.algorithmVersion && <span>{t("rec.version", { value: why.data.algorithmVersion })}</span>}
                            {why.data.configVersion && <span>{t("rec.configVersion", { value: why.data.configVersion })}</span>}
                            {why.data.calculatedAt && <span>{t("rec.calculatedAt", { value: formatWhen(why.data.calculatedAt, lang) })}</span>}
                          </div>
                        </>
                      )}
                    </div>
                  )}
                </article>
              );
            })}
          </div>
          {result.lastPage > 1 && (
            <div className="rec-actions">
              <button type="button" className="rec-btn" disabled={page <= 1} onClick={() => setPage((n) => n - 1)}>{t("rec.prev")}</button>
              <button type="button" className="rec-btn" disabled={page >= result.lastPage} onClick={() => setPage((n) => n + 1)}>{t("rec.next")}</button>
            </div>
          )}
        </>
      )}

      {reporting && <RecommendationReportDialog item={reporting} onClose={() => setReporting(null)} />}

      {pending && (
        <div className="rec-dialog" role="dialog" aria-modal="true" aria-labelledby="rec-reason-title">
          <div className="rec-dialog-card">
            <h2 id="rec-reason-title">{t("rec.reasonTitleHide")}</h2>
            <p>{t("rec.reasonHint")}</p>
            {feedbackError && <div className="rec-banner rec-banner--err" role="alert">{feedbackError}</div>}
            <label className="rec-reason-label">
              {t("rec.reasonLabel")}
              <textarea
                maxLength={2000}
                value={reason}
                onChange={(event) => setReason(event.target.value)}
              />
            </label>
            <div className="rec-actions">
              <button type="button" className="rec-btn" onClick={() => { setPending(null); setReason(""); setFeedbackError(""); }}>{t("rec.cancel")}</button>
              <button
                type="button"
                className="rec-btn rec-btn--primary"
                disabled={busyId === pending.item.id}
                onClick={() => sendFeedback(pending.item, "hide", { reason })}
              >
                {busyId === pending.item.id ? t("rec.saving") : t("rec.confirm")}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
