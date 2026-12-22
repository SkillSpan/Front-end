import { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useI18n } from "../../i18n/useI18n";
import { getTextDirection, getTextLanguage } from "../../utils/textDirection";
import {
  getTalentInvitation,
  INVITATION_RESPONSES,
  respondToTalentInvitation,
} from "./talentPrivacyApi";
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

function canAnswer(inv) {
  if (!inv) return false;
  if (inv.canRespond === true) return true;
  if (inv.canRespond === false) return false;
  return !inv.status || inv.status === "pending";
}

export default function TalentInvitationPage() {
  const { t, lang } = useI18n();
  const { id } = useParams();
  const navigate = useNavigate();
  const [state, setState] = useState({ status: "loading", data: null, error: null });
  const [busy, setBusy] = useState("");
  const [actionError, setActionError] = useState("");
  const [confirmDecline, setConfirmDecline] = useState(false);

  const fetchState = useCallback(async () => {
    try {
      return { status: "ready", data: await getTalentInvitation(id), error: null };
    } catch (err) {
      return {
        status: err?.status === 404 || err?.status === 403 ? "notfound" : "error",
        data: null,
        error: err,
      };
    }
  }, [id]);

  useEffect(() => {
    let alive = true;
    fetchState().then((next) => { if (alive) setState(next); });
    return () => { alive = false; };
  }, [fetchState]);

  const reload = () => {
    setState((prev) => ({ ...prev, status: "loading" }));
    fetchState().then(setState);
  };

  const respond = async (response) => {
    setBusy(response);
    setActionError("");
    try {
      await respondToTalentInvitation(id, response);
      setConfirmDecline(false);
      setState({ status: "ready", data: await getTalentInvitation(id), error: null });
    } catch (err) {
      setConfirmDecline(false);
      if (err?.status === 409) {
        reload();
        return;
      }
      setActionError(err?.message || t("talentInv.respondError"));
    } finally {
      setBusy("");
    }
  };

  const inv = state.data;
  const pending = canAnswer(inv);
  const message = inv?.message || "";

  return (
    <div className="ps-page">
      <header className="ps-head">
        <div>
          <h1 className="ps-title">{t("talentInv.detailTitle")}</h1>
          <p className="ps-subtitle">{t("talentInv.detailSubtitle")}</p>
        </div>
        <button type="button" className="ps-btn ps-btn--ghost" onClick={() => navigate("/talent-invitations")}>
          {t("talentInv.back")}
        </button>
      </header>

      <div className="ps-col ps-col--narrow">
        <section className="ps-card">
          {state.status === "loading" && <p className="ps-hint">{t("talentInv.loading")}</p>}

          {state.status === "notfound" && (
            <>
              <h2 className="ps-section-title">{t("talentInv.notFound")}</h2>
              <p className="ps-subtitle">{t("talentInv.notFoundBody")}</p>
            </>
          )}

          {state.status === "error" && (
            <>
              <div className="ps-banner ps-banner--err" role="alert">{state.error?.message || t("talentInv.loadError")}</div>
              <button type="button" className="ps-btn ps-btn--ghost" onClick={reload}>{t("talentInv.retry")}</button>
            </>
          )}

          {state.status === "ready" && inv && (
            <>
              <div className="ps-inv-detail-head">
                <div>
                  <p className="ps-hint">{t("talentInv.detailEyebrow")}</p>
                  <h2 className="ps-title">{inv.organizationName || t("talentInv.untitled")}</h2>
                </div>
                {inv.status && <span className="ps-inv-status">{statusLabel(inv.status, t)}</span>}
              </div>

              <dl className="ps-meta ps-inv-meta">
                {inv.projectTitle && (
                  <div>
                    <dt>{t("talentInv.project")}</dt>
                    <dd>{inv.projectTitle}</dd>
                  </div>
                )}
                {inv.roleName && (
                  <div>
                    <dt>{t("talentInv.role")}</dt>
                    <dd>{inv.roleName}</dd>
                  </div>
                )}
                {inv.createdAt && (
                  <div>
                    <dt>{t("talentInv.sentAt")}</dt>
                    <dd>{formatWhen(inv.createdAt, lang)}</dd>
                  </div>
                )}
                {inv.respondedAt && (
                  <div>
                    <dt>{t("talentInv.respondedAt")}</dt>
                    <dd>{formatWhen(inv.respondedAt, lang)}</dd>
                  </div>
                )}
              </dl>

              {message && (
                <div className="ps-consent">
                  <p className="ps-section-title">{t("talentInv.message")}</p>
                  <p
                    className="ps-consent-text"
                    dir={getTextDirection(message)}
                    lang={getTextLanguage(message)}
                  >
                    {message}
                  </p>
                </div>
              )}

              {inv.status && !pending && (
                <div className="ps-banner ps-banner--ok ps-inv-status-banner" role="status">
                  {inv.status === "accepted" || inv.status === "accept" ? t("talentInv.accepted") : t("talentInv.answered", { status: statusLabel(inv.status, t) })}
                </div>
              )}
              {actionError && <div className="ps-banner ps-banner--err" role="alert">{actionError}</div>}
              {pending && (
                <div className="ps-actions">
                  <button type="button" className="ps-btn ps-btn--ghost" disabled={Boolean(busy)} onClick={() => setConfirmDecline(true)}>
                    {t("talentInv.decline")}
                  </button>
                  <button type="button" className="ps-btn ps-btn--primary" disabled={Boolean(busy)} onClick={() => respond(INVITATION_RESPONSES.accept)}>
                    {busy === INVITATION_RESPONSES.accept ? t("talentInv.saving") : t("talentInv.accept")}
                  </button>
                </div>
              )}
            </>
          )}
        </section>
      </div>

      {confirmDecline && (
        <div className="ps-dialog-backdrop" role="presentation">
          <div className="ps-dialog" role="dialog" aria-labelledby="talent-inv-decline-title">
            <h2 id="talent-inv-decline-title" className="ps-section-title">{t("talentInv.declineTitle")}</h2>
            <p className="ps-hint">{t("talentInv.declineBody")}</p>
            <div className="ps-actions">
              <button type="button" className="ps-btn ps-btn--ghost" onClick={() => setConfirmDecline(false)} disabled={Boolean(busy)}>
                {t("talentInv.keep")}
              </button>
              <button type="button" className="ps-btn ps-btn--danger" onClick={() => respond(INVITATION_RESPONSES.decline)} disabled={Boolean(busy)}>
                {busy === INVITATION_RESPONSES.decline ? t("talentInv.saving") : t("talentInv.decline")}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
