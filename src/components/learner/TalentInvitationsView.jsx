import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useI18n } from "../../i18n/useI18n";
import { getTextDirection, getTextLanguage } from "../../utils/textDirection";
import { getMyTalentInvitations } from "./talentPrivacyApi";
import "./profile-settings.css";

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

function statusLabel(status, t) {
  if (status === "pending") return t("talentInv.status.pending");
  if (status === "accepted" || status === "accept") return t("talentInv.status.accepted");
  if (status === "declined" || status === "decline") return t("talentInv.status.declined");
  return status;
}

function invitationTitle(row, t) {
  return row.organizationName || row.projectTitle || (row.id != null ? t("talentInv.item", { id: row.id }) : t("talentInv.untitled"));
}

export default function TalentInvitationsView() {
  const { t, lang } = useI18n();
  const navigate = useNavigate();
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState("loading");
  const [error, setError] = useState("");
  const [result, setResult] = useState({ items: [], page: 1, lastPage: 1, total: 0 });

  const applyResult = (next) => {
    setResult(next);
    setPage(next.page);
    setStatus(next.items.length ? "ready" : "empty");
  };

  const load = async (nextPage = page) => {
    setStatus("loading");
    setError("");
    try {
      applyResult(await getMyTalentInvitations({ page: nextPage }));
    } catch (err) {
      setError(err?.message || t("talentInv.loadError"));
      setStatus("error");
    }
  };

  useEffect(() => {
    let alive = true;
    getMyTalentInvitations({ page })
      .then((next) => { if (alive) applyResult(next); })
      .catch((err) => {
        if (!alive) return;
        setError(err?.message || t("talentInv.loadError"));
        setStatus("error");
      });
    return () => { alive = false; };
  }, [page, t]);

  return (
    <div className="ps-page">
      <header className="ps-head">
        <div>
          <h1 className="ps-title">{t("talentInv.title")}</h1>
          <p className="ps-subtitle">{t("talentInv.subtitle")}</p>
        </div>
      </header>

      <div className="ps-col ps-col--narrow">
        {status === "loading" && (
          <section className="ps-card">
            <p className="ps-hint">{t("talentInv.loading")}</p>
          </section>
        )}

        {status === "error" && (
          <section className="ps-card">
            <div className="ps-banner ps-banner--err" role="alert">{error}</div>
            <button type="button" className="ps-btn ps-btn--ghost" onClick={() => load(page)}>{t("talentInv.retry")}</button>
          </section>
        )}

        {status === "empty" && (
          <section className="ps-card">
            <p className="ps-value">{t("talentInv.empty")}</p>
            <p className="ps-hint">{t("talentInv.emptyHint")}</p>
          </section>
        )}

        {status === "ready" && (
          <>
            <ul className="ps-inv-list">
              {result.items.map((row) => {
                const message = row.message || "";
                return (
                  <li key={row.id ?? invitationTitle(row, t)}>
                    <button
                      type="button"
                      className="ps-card ps-inv-card"
                      onClick={() => row.id != null && navigate(`/talent-invitations/${encodeURIComponent(row.id)}`)}
                      disabled={row.id == null}
                    >
                      <span className="ps-inv-detail-head">
                        <span>
                          <span className="ps-hint">{t("talentInv.detailEyebrow")}</span>
                          <span className="ps-inv-name">{invitationTitle(row, t)}</span>
                          {row.projectTitle && row.organizationName && (
                            <span className="ps-subtitle">{row.projectTitle}</span>
                          )}
                        </span>
                        {row.status && (
                          <span className={`ps-inv-status is-${row.status}`}>{statusLabel(row.status, t)}</span>
                        )}
                      </span>
                      {message && (
                        <span
                          className="ps-inv-preview"
                          dir={getTextDirection(message)}
                          lang={getTextLanguage(message)}
                        >
                          {message}
                        </span>
                      )}
                      <span className="ps-inv-foot">
                        {row.createdAt && <span className="ps-hint">{formatWhen(row.createdAt, lang)}</span>}
                        <span className="ps-inv-open">{t("talentInv.viewDetails")}</span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
            {result.lastPage > 1 && (
              <div className="ps-actions">
                <button type="button" className="ps-btn ps-btn--ghost" disabled={page <= 1} onClick={() => setPage((n) => n - 1)}>
                  {t("talentInv.prev")}
                </button>
                <button type="button" className="ps-btn ps-btn--ghost" disabled={page >= result.lastPage} onClick={() => setPage((n) => n + 1)}>
                  {t("talentInv.next")}
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
