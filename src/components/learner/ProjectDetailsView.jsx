import { getCurrentLang } from "../../i18n/currentLang";
import { localizedField } from "../../i18n/localizedField";
import { dateLocale } from "../../i18n/dateLocale";
import { applyToProject, withdrawApplication, getProject, getRecommendations, unwrapApiData } from "../../api";
import { useEffect, useMemo, useRef, useState } from "react";
import { applicationStatusLabel } from "../../utils/projectMapping";
import { L, useProjectsText } from "../../i18n/useProjectsText";
import { newEventAttempt, normalizeRecommendation, sendRecommendationEvent } from "./recommendationsApi";

const TYPE_LABELS = { company_sponsored: "Real Project", simulation: "Simulation Project" };
const DIFFICULTY_LABELS = { 1: "Beginner", 2: "Intermediate", 3: "Intermediate", 4: "Advanced", 5: "Expert" };

function hoursText(L, value) {
  return /^\d+(\.\d+)?$/.test(String(value)) ? L("{n} h", { n: value }) : L(value);
}

function durationText(L, project) {
  return project.durationWeeks ? L("{n} weeks", { n: project.durationWeeks }) : L(project.estimatedDuration);
}

function normalizeProject(raw) {
  const p = unwrapApiData(raw) || raw || {};
  const rawRequirements = p.required_skills ?? p.requiredSkills ?? p.requirements ?? [];
  const requirements = (Array.isArray(rawRequirements) ? rawRequirements : []).map((item) => ({
    skillName: item.skill_name ?? item.skill?.name ?? item.name ?? L("Skill"),
    minLevel: Number(item.minimum_required_level ?? item.minimum_level ?? item.minLevel ?? 1),
    maxLevel: 5,
    yourLevel: Number(item.current_level ?? item.your_level ?? item.yourLevel ?? 0),
    isCritical: Boolean(item.is_critical_entry ?? item.is_critical ?? item.isCritical),
  }));
  const rawOutcomes = p.learning_outcomes ?? p.learningOutcomes ?? [];
  const outcomes = Array.isArray(rawOutcomes) ? rawOutcomes : [];
  const dates = (value) => value ? new Date(value).toLocaleDateString(dateLocale()) : L("Not specified");
  const startDate = dates(p.start_date ?? p.startDate);
  const endDate = dates(p.end_date ?? p.endDate);
  return {
    ...p,
    id: p.id ?? p.project_id ?? p.uuid ?? null,
    title: localizedField(p, "title", getCurrentLang()) || p.name || "Untitled project",
    description: localizedField(p, "description", getCurrentLang()),
    type: TYPE_LABELS[p.type ?? p.project_type] ?? p.type ?? p.project_type ?? "Real Project",
    difficulty: DIFFICULTY_LABELS[p.difficulty] ?? p.difficulty ?? "Not specified",
    matchScore: (p.match_score ?? p.matchScore) == null ? null : Number(p.match_score ?? p.matchScore),
    estimatedHours: p.estimated_hours ?? p.estimatedHours ?? "Not specified",
    estimatedDuration: p.estimated_duration ?? p.duration ?? (p.duration_days ? `${p.duration_days} days` : "Not specified"),
    durationWeeks: !p.estimated_duration && !p.duration && p.duration_days ? Math.max(1, Math.round(p.duration_days / 7)) : null,
    startDate, endDate,
    workMode: p.work_mode ?? p.workMode ?? "Not specified",
    sponsor: p.organization?.title ?? p.organization?.name ?? "Not specified",
    sponsorRole: p.role ?? p.career_role?.title ?? "Not specified",
    openSpots: p.capacity_state?.seats_remaining ?? p.capacity_state?.remaining ?? p.open_spots ?? null,
    totalSpots: p.capacity_state?.capacity ?? p.capacity ?? null,
    deadline: dates(p.application_deadline ?? p.deadline),
    objectives: Array.isArray(p.objectives) ? p.objectives : (typeof p.objectives === "string" ? p.objectives.split(/\r?\n/).filter(Boolean) : []),
    requirements,
    learningOutcomes: outcomes.map((o) => typeof o === "string" ? { skill: o, gain: "Not specified", impact: "Not specified" } : ({ skill: o.skill ?? o.name ?? o.title ?? L("Learning outcome"), gain: o.gain ?? o.outcome ?? "Not specified", impact: o.impact ?? "Not specified" })),
    // GET /projects/{id} sends eligibility: { eligible, reasons[], skill_failures[] }.
    isEligible: p.eligibility?.eligible ?? null,
    eligibilityNote: (Array.isArray(p.eligibility?.reasons) && p.eligibility.reasons.filter(Boolean).join(" "))
      || p.eligibility?.message || p.eligibility_reason || L("Eligibility details were not provided by the server."),
    phase: p.roadmap_phase ?? p.phase ?? "—",
    phaseName: p.roadmap_phase_name ?? p.phase_name ?? "",
    tags: p.tags ?? [],
    application_id: p.application_id ?? p.application?.id ?? null,
  };
}

// ═══════════════════════════════════════════════════════════════════════════════
// ATOMS
// ═══════════════════════════════════════════════════════════════════════════════
// eslint-disable-next-line no-unused-vars -- retained Vercel page variant
function Sk({ w = "100%", h = 14, r = 8 }) {
  return <div className="shimmer" style={{ width: w, height: h, borderRadius: r }} />;
}
// eslint-disable-next-line no-unused-vars -- retained Vercel page variant
function Bar({ pct, color, h = 5 }) {
  return (
    <div className="w-full rounded-full bg-[#f1f3fa] overflow-hidden" style={{ height: h }}>
      <div
        className="h-full rounded-full transition-all"
        style={{ width: `${Math.min(Math.max(pct, 0), 100)}%`, background: color }}
      />
    </div>
  );
}
function LevelDots({ current, required, max = 5 }) {
  return (
    <div className="flex items-center gap-[3px]">
      {Array.from({ length: max }).map((_, i) => {
        const filled = i < current;
        const req = i < required;
        const color = filled ? (current >= required ? "#059669" : "#f59e0b") : req ? "rgba(239,68,68,0.3)" : "#e2e5ef";
        return <span key={i} className="w-[7px] h-[7px] rounded-full" style={{ background: color }} />;
      })}
    </div>
  );
}
function StatusPill({ status }) {
  const { L } = useProjectsText();
  const cfg = {
    Submitted: { bg: "rgba(59,139,255,0.08)", border: "rgba(59,139,255,0.2)", dot: "#3b8bff", text: "#3b8bff" },
    "Under Review": { bg: "rgba(245,158,11,0.08)", border: "rgba(245,158,11,0.2)", dot: "#f59e0b", text: "#f59e0b" },
    Accepted: { bg: "rgba(5,150,105,0.08)", border: "rgba(5,150,105,0.2)", dot: "#059669", text: "#059669" },
    Rejected: { bg: "rgba(239,68,68,0.08)", border: "rgba(239,68,68,0.2)", dot: "#ef4444", text: "#ef4444" },
    Withdrawn: { bg: "rgba(148,163,184,0.08)", border: "rgba(148,163,184,0.2)", dot: "#94a3b8", text: "#94a3b8" },
  };
  const c = cfg[status] ?? cfg.Submitted;
  return (
    <span
      className="inline-flex items-center gap-[5px] text-[12px] font-['Inter:Semi_Bold',sans-serif] font-semibold px-[10px] py-[4px] rounded-full border"
      style={{ background: c.bg, borderColor: c.border, color: c.text }}
    >
      <span className="w-[6px] h-[6px] rounded-full" style={{ background: c.dot }} />
      {L(status)}
    </span>
  );
}
function SectionLabel({ children }) {
  return (
    <p className="text-[11px] font-['Inter:Semi_Bold',sans-serif] font-semibold text-[#94a3b8] uppercase tracking-wide mb-[10px]">
      {children}
    </p>
  );
}
// ═══════════════════════════════════════════════════════════════════════════════
// PROJECT DETAILS SCREEN
// ═══════════════════════════════════════════════════════════════════════════════
function DetailsScreen({ project, onApply, onBack, recState, onRecAction }) {
  const { L } = useProjectsText();
  const [expandObjectives, setExpandObjectives] = useState(true);
  const metFull = project.requirements.filter((r) => r.yourLevel >= r.minLevel).length;
  return (
    <div className="flex flex-col h-full overflow-hidden">
      {/* Header */}
      <div className="bg-white border-b border-[#e8eaf0] px-[32px] max-sm:px-[16px] py-[18px] shrink-0">
        <div className="flex items-center gap-[10px] mb-[14px]">
          <button
            onClick={onBack}
            className="shrink-0 whitespace-nowrap flex items-center gap-[5px] text-[12px] font-['Inter:Medium',sans-serif] font-medium text-[#94a3b8] hover:text-[#3b8bff] transition-colors"
          >
            <svg aria-hidden="true" focusable="false" width="12" height="12" viewBox="0 0 12 12" fill="none">
              <path
                d="M8 2L4 6l4 4"
                stroke="currentColor"
                strokeWidth="1.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            {L("Projects")}
          </button>
          <span className="text-[#e2e5ef]">/</span>
          <span className="text-[12px] font-['Inter:Regular',sans-serif] text-[#64748b] line-clamp-1 min-w-0 max-w-[300px]">
            {project.title}
          </span>
        </div>

        <div className="flex items-start gap-[16px]">
          {/* Icon */}
          <div className="flex-1 min-w-0">
            <div className="flex flex-wrap items-start justify-between gap-[12px]">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-[6px] mb-[4px]">
                  <span className="text-[11px] font-['Inter:Semi_Bold',sans-serif] font-semibold text-[#3b8bff] bg-[rgba(59,139,255,0.1)] px-[7px] py-[1px] rounded-full">
                    {L("Project details")}
                  </span>
                  {project.phase !== "—" && (
                    <span className="text-[11px] font-['Inter:Medium',sans-serif] font-medium text-[#7c3aed] bg-[rgba(124,58,237,0.08)] px-[7px] py-[1px] rounded-full">
                      {[L("Phase {n}", { n: project.phase }), project.phaseName].filter(Boolean).join(" · ")}
                    </span>
                  )}
                </div>
                <h1 className="font-['Inter:Bold',sans-serif] font-bold text-[20px] text-[#0a0b14] leading-tight">
                  {project.title}
                </h1>
              </div>
              {/* Rec actions */}
              {recState === "default" && (
                <div className="flex items-center gap-[6px] shrink-0">
                  <button
                    onClick={() => onRecAction("saved")}
                    className="flex items-center gap-[5px] px-[10px] py-[6px] rounded-[8px] bg-[#f1f3fa] hover:bg-[rgba(59,139,255,0.08)] hover:text-[#3b8bff] text-[#64748b] text-[11px] font-['Inter:Medium',sans-serif] font-medium transition-all border border-transparent hover:border-[rgba(59,139,255,0.2)]"
                  >
                    <svg aria-hidden="true" focusable="false" width="12" height="12" viewBox="0 0 12 12" fill="none">
                      <path d="M2 2h8v9L6 8.5 2 11V2z" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round" />
                    </svg>
                    {L("Save")}
                  </button>
                  <button
                    onClick={() => onRecAction("hidden")}
                    className="flex items-center gap-[5px] px-[10px] py-[6px] rounded-[8px] bg-[#f1f3fa] hover:bg-[#e8eaf0] text-[#64748b] text-[11px] font-['Inter:Medium',sans-serif] font-medium transition-all"
                  >
                    <svg aria-hidden="true" focusable="false" width="12" height="12" viewBox="0 0 12 12" fill="none">
                      <path d="M1 6s2-4 5-4 5 4 5 4-2 4-5 4-5-4-5-4z" stroke="currentColor" strokeWidth="1.2" />
                      <path d="M2 2l8 8" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
                    </svg>
                    {L("Hide")}
                  </button>
                </div>
              )}
              {recState === "saved" && (
                <div className="flex items-center gap-[6px] text-[11px] font-['Inter:Medium',sans-serif] font-medium text-[#3b8bff] bg-[rgba(59,139,255,0.08)] border border-[rgba(59,139,255,0.2)] px-[10px] py-[6px] rounded-[8px] shrink-0">
                  <svg aria-hidden="true" focusable="false" width="12" height="12" viewBox="0 0 12 12" fill="none">
                    <path
                      d="M2 2h8v9L6 8.5 2 11V2z"
                      fill="#3b8bff"
                      stroke="#3b8bff"
                      strokeWidth="1.2"
                      strokeLinejoin="round"
                    />
                  </svg>
                  {L("Saved")} ·{" "}
                  <button onClick={() => onRecAction("default")} className="underline opacity-60 hover:opacity-100">
                    {L("Undo")}
                  </button>
                </div>
              )}
              {recState === "hidden" && (
                <div className="flex items-center gap-[6px] text-[11px] font-['Inter:Medium',sans-serif] font-medium text-[#94a3b8] bg-[#f1f3fa] border border-[#e8eaf0] px-[10px] py-[6px] rounded-[8px] shrink-0">
                  {L("Hidden")} ·{" "}
                  <button onClick={() => onRecAction("default")} className="underline hover:text-[#64748b]">
                    {L("Undo")}
                  </button>
                </div>
              )}
            </div>

            {/* Meta chips */}
            <div className="flex items-center gap-[8px] mt-[8px] flex-wrap">
              {[
                { l: L(project.type) },
                { l: L(project.difficulty) },
                { l: hoursText(L, project.estimatedHours) },
                { l: durationText(L, project) },
                { l: L(project.workMode) },
                { l: project.openSpots != null ? L("{n} spots left", { n: project.openSpots }) : null },
              ]
                .filter((m, i, all) => m.l && m.l !== L("Not specified") && all.findIndex((x) => x.l === m.l) === i)
                .map((m) => (
                <span
                  key={m.l}
                  className="flex items-center gap-[4px] text-[11px] font-['Inter:Regular',sans-serif] text-[#64748b] bg-[#f8f9fd] border border-[#eef0f8] px-[8px] py-[3px] rounded-full"
                >
                  {m.l}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Body */}
      <div className="workspace-panes flex flex-1 overflow-hidden">
        {/* Left: main content */}
        <div className="flex-1 overflow-y-auto px-[32px] max-sm:px-[16px] py-[24px] flex flex-col gap-[24px]">
          {/* Eligibility banner */}
          {project.isEligible === false ? (
            <div className="flex items-start gap-[10px] bg-[rgba(239,68,68,0.06)] border border-[rgba(239,68,68,0.18)] rounded-[12px] px-[16px] py-[12px]">
              <span className="text-[16px] mt-[1px] text-[#ef4444]">✕</span>
              <div>
                <p className="font-['Inter:Semi_Bold',sans-serif] font-semibold text-[13px] text-[#ef4444] mb-[2px]">
                  {L("You are not eligible for this project yet")}
                </p>
                <p className="text-[12px] font-['Inter:Regular',sans-serif] text-[#64748b] leading-[1.5]">
                  {project.eligibilityNote}
                </p>
              </div>
            </div>
          ) : project.isEligible === true && (
            <div className="flex items-start gap-[10px] bg-[rgba(5,150,105,0.06)] border border-[rgba(5,150,105,0.18)] rounded-[12px] px-[16px] py-[12px]">
              <span className="text-[16px] mt-[1px]">✓</span>
              <div>
                <p className="font-['Inter:Semi_Bold',sans-serif] font-semibold text-[13px] text-[#059669] mb-[2px]">
                  {L("You are eligible for this project")}
                </p>
                <p className="text-[12px] font-['Inter:Regular',sans-serif] text-[#64748b] leading-[1.5]">
                  {project.eligibilityNote}
                </p>
              </div>
            </div>
          )}

          {/* About */}
          <div>
            <SectionLabel>{L("About this project")}</SectionLabel>
            <p className="text-[13px] font-['Inter:Regular',sans-serif] text-[#64748b] leading-[1.7]">
              {project.description}
            </p>
            <div className="flex flex-wrap gap-[6px] mt-[10px]">
              {project.tags.map((t) => (
                <span
                  key={t}
                  className="text-[11px] font-['Inter:Medium',sans-serif] font-medium text-[#64748b] bg-[#f1f3fa] border border-[#e8eaf0] px-[8px] py-[2px] rounded-full"
                >
                  {t}
                </span>
              ))}
            </div>
          </div>

          {/* Objectives */}
          <div>
            <button
              onClick={() => setExpandObjectives(!expandObjectives)}
              className="flex items-center justify-between w-full mb-[10px]"
            >
              <SectionLabel>{L("Project objectives")}</SectionLabel>
              <svg aria-hidden="true" focusable="false"
                width="12"
                height="12"
                viewBox="0 0 12 12"
                fill="none"
                className={`transition-transform ${expandObjectives ? "rotate-180" : ""}`}
              >
                <path
                  d="M2 4l4 4 4-4"
                  stroke="#94a3b8"
                  strokeWidth="1.3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </button>
            {expandObjectives && (
              <ul className="flex flex-col gap-[8px]">
                {project.objectives.map((o, i) => (
                  <li key={i} className="flex items-start gap-[10px]">
                    <span className="w-[18px] h-[18px] rounded-full flex items-center justify-center text-[11px] font-['Inter:Bold',sans-serif] font-bold text-[#3b8bff] bg-[rgba(59,139,255,0.1)] shrink-0 mt-[1px]">
                      {i + 1}
                    </span>
                    <span className="text-[13px] font-['Inter:Regular',sans-serif] text-[#64748b] leading-[1.6]">
                      {o}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Requirements */}
          <div>
            <SectionLabel>
              {L("Skill requirements ({a}/{b} met)", { a: metFull, b: project.requirements.length })}
            </SectionLabel>
            <div className="flex flex-col gap-[8px]">
              {project.requirements.map((r) => {
                const met = r.yourLevel >= r.minLevel;
                return (
                  <div
                    key={r.skillName}
                    className={`rounded-[10px] border p-[12px] flex items-center gap-[14px] ${met ? "border-[rgba(5,150,105,0.15)] bg-[rgba(5,150,105,0.03)]" : "border-[rgba(239,68,68,0.18)] bg-[rgba(239,68,68,0.03)]"}`}
                  >
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-[6px] mb-[5px]">
                        <span
                          className={`w-[6px] h-[6px] rounded-full shrink-0 ${met ? "bg-[#059669]" : "bg-[#ef4444]"}`}
                        />
                        <span className="font-['Inter:Semi_Bold',sans-serif] font-semibold text-[12px] text-[#0a0b14]">
                          {r.skillName}
                        </span>
                        {r.isCritical && (
                          <span className="text-[11px] font-['Inter:Semi_Bold',sans-serif] font-semibold text-[#f59e0b] bg-[rgba(245,158,11,0.1)] border border-[rgba(245,158,11,0.2)] px-[5px] py-[1px] rounded-full">
                            {L("Critical")}
                          </span>
                        )}
                      </div>
                      <LevelDots current={r.yourLevel} required={r.minLevel} max={r.maxLevel} />
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-[11px] font-['Inter:Regular',sans-serif] text-[#94a3b8]">{L("Your level")}</p>
                      <p
                        className={`text-[15px] font-['Inter:Bold',sans-serif] font-bold leading-tight ${met ? "text-[#059669]" : "text-[#ef4444]"}`}
                      >
                        L{r.yourLevel}
                      </p>
                      <p className="text-[11px] font-['Inter:Regular',sans-serif] text-[#94a3b8]">{L("Min: L{n}", { n: r.minLevel })}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Learning outcomes */}
          <div>
            <SectionLabel>{L("Learning outcomes")}</SectionLabel>
            <div className="grid grid-cols-2 max-sm:grid-cols-1 gap-[8px]">
              {project.learningOutcomes.map((lo) => {
                const col = lo.impact === "High" ? "#059669" : lo.impact === "Medium" ? "#f59e0b" : "#94a3b8";
                return (
                  <div key={lo.skill} className="bg-[#fafbff] border border-[#eef0f8] rounded-[10px] p-[12px]">
                    <div className="flex items-center justify-between gap-[6px] mb-[4px]">
                      <span className="font-['Inter:Semi_Bold',sans-serif] font-semibold text-[12px] text-[#0a0b14]">
                        {lo.skill}
                      </span>
                      <span className="text-[11px] font-['Inter:Medium',sans-serif] font-medium" style={{ color: col }}>
                        {lo.impact}
                      </span>
                    </div>
                    <p className="text-[11px] font-['Inter:Bold',sans-serif] font-bold" style={{ color: col }}>
                      {lo.gain}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Schedule */}
          <div>
            <SectionLabel>{L("Schedule & logistics")}</SectionLabel>
            <div className="grid grid-cols-3 max-sm:grid-cols-2 gap-[8px]">
              {[
                { l: L("Start"), v: L(project.startDate) },
                { l: L("End"), v: L(project.endDate) },
                { l: L("Application deadline"), v: L(project.deadline) },
                { l: L("Work mode"), v: L(project.workMode) },
                { l: L("Capacity"), v: project.openSpots != null && project.totalSpots != null ? L("{n} of {m} spots open", { n: project.openSpots, m: project.totalSpots }) : L("Not specified") },
                { l: L("Sponsor"), v: L(project.sponsor) },
              ].map((s) => (
                <div key={s.l} className="bg-[#f8f9fd] border border-[#eef0f8] rounded-[10px] p-[10px]">
                  <p className="text-[11px] font-['Inter:Regular',sans-serif] text-[#94a3b8] mb-[2px]">{s.l}</p>
                  <p className="text-[12px] font-['Inter:Semi_Bold',sans-serif] font-semibold text-[#0a0b14]">{s.v}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Sponsor */}
          <div className="bg-white border border-[#e8eaf0] rounded-[12px] p-[16px] flex items-center gap-[14px]">
            <div>
              <p className="font-['Inter:Semi_Bold',sans-serif] font-semibold text-[13px] text-[#0a0b14]">
                {project.sponsor}
              </p>
              <p className="text-[11px] font-['Inter:Regular',sans-serif] text-[#94a3b8]">
                {L("Mentored by a {role}", { role: L(project.sponsorRole) })}
              </p>
            </div>
          </div>
        </div>

        {/* Right sidebar: apply CTA */}
        <div className="w-[280px] shrink-0 border-l border-[#e8eaf0] bg-[#fafbff] px-[20px] py-[24px] flex flex-col gap-[16px] overflow-y-auto">
          {/* Match */}
          {project.matchScore != null && <div className="bg-white border border-[#e8eaf0] rounded-[14px] p-[16px] text-center">
            <div className="relative w-[80px] h-[80px] mx-auto ">
              <svg aria-hidden="true" focusable="false" width="80" height="80" viewBox="0 0 80 80">
                <circle cx="40" cy="40" r="34" fill="none" stroke="#f1f3fa" strokeWidth="6" />
                <circle
                  cx="40"
                  cy="40"
                  r="34"
                  fill="none"
                  stroke="url(#matchGrad)"
                  strokeWidth="6"
                  strokeDasharray={`${(project.matchScore / 100) * 213.6} ${213.6}`}
                  strokeLinecap="round"
                  transform="rotate(-90 40 40)"
                />
                <defs>
                  <linearGradient id="matchGrad" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stopColor="#059669" />
                    <stop offset="100%" stopColor="#3b8bff" />
                  </linearGradient>
                </defs>
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="font-['Inter:Bold',sans-serif] font-bold text-[22px] text-[#059669] leading-none">
                  {project.matchScore}
                </span>
                <span className="text-[11px] font-['Inter:Regular',sans-serif] text-[#94a3b8]">{L("% match")}</span>
              </div>
            </div>
          </div>}

          {/* Deadline urgency */}
          <div className="flex items-center gap-[8px] bg-[rgba(245,158,11,0.07)] border border-[rgba(245,158,11,0.2)] rounded-[10px] px-[12px] py-[10px]">
            <div>
              <p className="text-[11px] font-['Inter:Semi_Bold',sans-serif] font-semibold text-[#f59e0b]">
                {L("Deadline: {d}", { d: L(project.deadline) })}
              </p>
              {project.openSpots != null && (
                <p className="text-[11px] font-['Inter:Regular',sans-serif] text-[#94a3b8]">
                  {L("{n} spots remaining", { n: project.openSpots })}
                </p>
              )}
            </div>
          </div>

          {/* Apply CTA */}
          <button
            onClick={onApply}
            className="w-full py-[12px] rounded-[12px] text-[14px] font-['Inter:Semi_Bold',sans-serif] font-semibold text-white shadow-[0_4px_16px_rgba(59,139,255,0.3)] hover:shadow-[0_6px_20px_rgba(59,139,255,0.4)] transition-all"
            style={{ background: "linear-gradient(135deg,#3b8bff,#7c3aed)" }}
          >
            {L("Apply to Project")} <span aria-hidden="true" className="inline-block rtl:-scale-x-100">→</span>
          </button>
        </div>
      </div>
      {/* Fixed because the page itself scrolls on phones and tablets; the spacer keeps the end reachable
          and pe leaves room for the floating support button. */}
      <div aria-hidden="true" className="lg:hidden h-[63px] shrink-0" />
      <div className="lg:hidden fixed bottom-0 inset-x-0 sm:start-[var(--ls-rail,0px)] z-30 border-t border-[#e8eaf0] bg-white py-[10px] ps-[16px] pe-[88px]">
        <button type="button" onClick={onApply} className="w-full h-[42px] rounded-[10px] text-[14px] font-semibold text-white" style={{ background: "linear-gradient(135deg,#3b8bff,#7c3aed)" }}>
          {L("Apply")}
        </button>
      </div>
    </div>
  );
}
// ═══════════════════════════════════════════════════════════════════════════════
// APPLY FORM
// ═══════════════════════════════════════════════════════════════════════════════
function ApplyFormScreen({ project, initial = {}, onSubmit, onBack }) {
  const { L } = useProjectsText();
  const [motivation, setMotivation] = useState(initial.motivation ?? "");
  const [experience, setExperience] = useState(initial.experience ?? "");
  const [hours, setHours] = useState(initial.availability ?? "");
  const [agree, setAgree] = useState(Boolean(initial.motivation));
  const valid = motivation.length >= 50 && hours !== "" && agree;
  return (
    <div className="flex flex-col h-full overflow-hidden">
      <div className="bg-white border-b border-[#e8eaf0] px-[32px] max-sm:px-[16px] py-[16px] shrink-0">
        <div className="flex items-center gap-[10px] mb-[12px]">
          <button
            onClick={onBack}
            className="flex items-center gap-[5px] text-[12px] font-['Inter:Medium',sans-serif] font-medium text-[#94a3b8] hover:text-[#3b8bff] transition-colors"
          >
            <svg aria-hidden="true" focusable="false" width="12" height="12" viewBox="0 0 12 12" fill="none">
              <path
                d="M8 2L4 6l4 4"
                stroke="currentColor"
                strokeWidth="1.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            {L("Back to Project")}
          </button>
        </div>
        <div className="flex items-center gap-[8px]">
          <div>
            <p className="text-[11px] font-['Inter:Regular',sans-serif] text-[#94a3b8]">{L("Applying to")}</p>
            <p className="font-['Inter:Semi_Bold',sans-serif] font-semibold text-[14px] text-[#0a0b14]">
              {project.title}
            </p>
          </div>
        </div>
        {/* Progress */}
        <div className="flex items-center gap-[6px] mt-[14px]">
          {[L("Review details"), L("Application form"), L("Confirm & submit")].map((s, i) => (
            <div key={s} className="flex items-center gap-[6px] flex-1">
              <div
                className={`w-[18px] h-[18px] rounded-full flex items-center justify-center text-[11px] font-['Inter:Bold',sans-serif] font-bold shrink-0 ${i === 1 ? "text-white" : i < 1 ? "bg-[#059669] text-white" : "bg-[#f1f3fa] text-[#94a3b8]"}`}
                style={i === 1 ? { background: "linear-gradient(135deg,#3b8bff,#7c3aed)" } : i < 1 ? {} : {}}
              >
                {i < 1 ? "✓" : i + 1}
              </div>
              <span
                className={`${i === 1 ? "" : "max-sm:hidden"} text-[11px] font-['Inter:Medium',sans-serif] font-medium ${i === 1 ? "text-[#0a0b14]" : "text-[#94a3b8]"}`}
              >
                {s}
              </span>
              {i < 2 && <div className={`flex-1 h-px ${i < 1 ? "bg-[#059669]" : "bg-[#e8eaf0]"}`} />}
            </div>
          ))}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-[32px] max-sm:px-[16px] py-[24px]">
        <div className="max-w-[640px] flex flex-col gap-[20px]">
          <div>
            <label className="block text-[12px] font-['Inter:Semi_Bold',sans-serif] font-semibold text-[#0a0b14] mb-[6px]">
              {L("Why are you interested in this project?")} <span className="text-[#ef4444]">*</span>
            </label>
            <textarea
              value={motivation}
              onChange={(e) => setMotivation(e.target.value)}
              rows={5}
              placeholder={L("Describe what attracts you to this project, how it aligns with your learning goals, and what you hope to achieve… (min. 50 characters)")}
              className="w-full px-[14px] py-[12px] bg-white border border-[#e8eaf0] rounded-[10px] text-[13px] max-sm:text-[16px] font-['Inter:Regular',sans-serif] text-[#0a0b14] placeholder:text-[#94a3b8] focus:outline-none focus:border-[#3b8bff] transition-colors resize-none leading-[1.6]"
            />
            <div className="flex justify-between mt-[4px]">
              <p className="text-[11px] font-['Inter:Regular',sans-serif] text-[#94a3b8]">{L("Minimum 50 characters")}</p>
              <p
                className={`text-[11px] font-['Inter:Regular',sans-serif] ${motivation.length >= 50 ? "text-[#059669]" : "text-[#94a3b8]"}`}
              >
                {L("{n} chars", { n: motivation.length })}
              </p>
            </div>
          </div>

          <div>
            <label className="block text-[12px] font-['Inter:Semi_Bold',sans-serif] font-semibold text-[#0a0b14] mb-[6px]">
              {L("Available hours per week")} <span className="text-[#ef4444]">*</span>
            </label>
            <select
              value={hours}
              onChange={(e) => setHours(e.target.value)}
              className="w-full h-[42px] px-[14px] bg-white border border-[#e8eaf0] rounded-[10px] text-[13px] max-sm:text-[16px] font-['Inter:Regular',sans-serif] text-[#0a0b14] focus:outline-none focus:border-[#3b8bff] transition-colors cursor-pointer"
            >
              <option value="">{L("Select available hours…")}</option>
              <option value="4">{L("{n} h / week", { n: 4 })}</option>
              <option value="8">{L("{n} h / week", { n: 8 })}</option>
              <option value="12">{L("{n} h / week", { n: 12 })}</option>
              <option value="16">{L("{n} h / week", { n: "16+" })}</option>
            </select>
            <p className="text-[11px] font-['Inter:Regular',sans-serif] text-[#94a3b8] mt-[4px]">
              {L("This project is estimated at {hours} total over {duration}", { hours: hoursText(L, project.estimatedHours), duration: durationText(L, project) })}
            </p>
          </div>

          <div>
            <label className="block text-[12px] font-['Inter:Semi_Bold',sans-serif] font-semibold text-[#0a0b14] mb-[6px]">
              {L("Relevant experience or prior work")} <span className="text-[#94a3b8] font-normal">{L("(optional)")}</span>
            </label>
            <textarea
              value={experience}
              onChange={(e) => setExperience(e.target.value)}
              rows={3}
              placeholder={L("Link to GitHub, portfolio, or briefly describe relevant experience…")}
              className="w-full px-[14px] py-[12px] bg-white border border-[#e8eaf0] rounded-[10px] text-[13px] max-sm:text-[16px] font-['Inter:Regular',sans-serif] text-[#0a0b14] placeholder:text-[#94a3b8] focus:outline-none focus:border-[#3b8bff] transition-colors resize-none"
            />
          </div>

          <div className="flex items-start gap-[10px] bg-[#f8f9fd] border border-[#eef0f8] rounded-[10px] px-[14px] py-[12px]">
            <input
              type="checkbox"
              id="agree"
              checked={agree}
              onChange={(e) => setAgree(e.target.checked)}
              className="mt-[2px] w-[14px] h-[14px] accent-[#3b8bff] cursor-pointer shrink-0"
            />
            <label
              htmlFor="agree"
              className="text-[12px] font-['Inter:Regular',sans-serif] text-[#64748b] leading-[1.55] cursor-pointer"
            >
              {L("I confirm that I meet the skill requirements listed for this project and that the information I am providing is accurate. I understand that misrepresentation may result in application rejection.")}
            </label>
          </div>

          <div className="flex items-center gap-[10px] pt-[4px]">
            <button
              onClick={onBack}
              className="px-[20px] py-[11px] rounded-[11px] text-[13px] font-['Inter:Medium',sans-serif] font-medium text-[#64748b] bg-white border border-[#e8eaf0] hover:bg-[#f8f9fd] transition-all"
            >
              {L("Back")}
            </button>
            <button
              onClick={valid ? () => onSubmit({ motivation, availability: hours, ...(experience.trim() && { experience: experience.trim() }) }) : undefined}
              className={`flex-1 py-[11px] rounded-[11px] text-[14px] font-['Inter:Semi_Bold',sans-serif] font-semibold text-white transition-all ${valid ? "shadow-[0_4px_16px_rgba(59,139,255,0.3)] hover:shadow-[0_6px_20px_rgba(59,139,255,0.4)]" : "opacity-40 cursor-not-allowed"}`}
              style={{ background: "linear-gradient(135deg,#3b8bff,#7c3aed)" }}
            >
              {L("Review Application")} <span aria-hidden="true" className="inline-block rtl:-scale-x-100">→</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
// ═══════════════════════════════════════════════════════════════════════════════
// APPLY CONFIRMATION
// ═══════════════════════════════════════════════════════════════════════════════
function ApplyConfirmScreen({ project, applicationData, onConfirm, onBack }) {
  const { L } = useProjectsText();
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  async function handleConfirm() {
    if (!project?.id || submitting) return;
    setSubmitting(true);
    setSubmitError("");
    try {
      const response = await applyToProject(project.id, { application_data: applicationData || {} });
      onConfirm(unwrapApiData(response));
    } catch (error) {
      setSubmitError(error?.message || L("Unable to submit the request to the server."));
    } finally {
      setSubmitting(false);
    }
  }
  return (
    <div className="flex flex-col h-full overflow-hidden">
      {submitError && <div role="alert" className="mx-8 mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">{submitError}</div>}
      <div className="bg-white border-b border-[#e8eaf0] px-[32px] max-sm:px-[16px] py-[16px] shrink-0">
        <button
          onClick={onBack}
          className="flex items-center gap-[5px] text-[12px] font-['Inter:Medium',sans-serif] font-medium text-[#94a3b8] hover:text-[#3b8bff] transition-colors mb-[12px]"
        >
          <svg aria-hidden="true" focusable="false" width="12" height="12" viewBox="0 0 12 12" fill="none">
            <path
              d="M8 2L4 6l4 4"
              stroke="currentColor"
              strokeWidth="1.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          {L("Back to form")}
        </button>
        {/* Progress */}
        <div className="flex items-center gap-[6px]">
          {[L("Review details"), L("Application form"), L("Confirm & submit")].map((s, i) => (
            <div key={s} className="flex items-center gap-[6px] flex-1">
              <div
                className={`w-[18px] h-[18px] rounded-full flex items-center justify-center text-[11px] font-['Inter:Bold',sans-serif] font-bold shrink-0 bg-[#059669] text-white`}
              >
                {i < 2 ? "✓" : "3"}
              </div>
              <span
                className={`${i === 2 ? "" : "max-sm:hidden"} text-[11px] font-['Inter:Medium',sans-serif] font-medium ${i === 2 ? "text-[#0a0b14]" : "text-[#94a3b8]"}`}
              >
                {s}
              </span>
              {i < 2 && <div className="flex-1 h-px bg-[#059669]" />}
            </div>
          ))}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-[32px] max-sm:px-[16px] py-[32px]">
        <div className="max-w-[600px] flex flex-col gap-[20px]">
          <div>
            <h2 className="font-['Inter:Bold',sans-serif] font-bold text-[20px] text-[#0a0b14] mb-[4px]">
              {L("Review your application")}
            </h2>
            <p className="text-[13px] font-['Inter:Regular',sans-serif] text-[#64748b]">
              {L("Check the details below before submitting. Once submitted, you will receive a confirmation and the project owner will be notified.")}
            </p>
          </div>

          {/* Project card */}
          <div className="bg-white border border-[#e8eaf0] rounded-[14px] p-[18px] flex items-start gap-[14px]">
            <div className="flex-1">
              <p className="font-['Inter:Semi_Bold',sans-serif] font-semibold text-[14px] text-[#0a0b14]">
                {project.title}
              </p>
              <div className="flex flex-wrap items-center gap-[8px] mt-[4px] text-[11px] font-['Inter:Regular',sans-serif] text-[#94a3b8]">
                <span>{L(project.type)}</span>
                <span>·</span>
                <span>{durationText(L, project)}</span>
                <span>·</span>
                <span>{project.sponsor}</span>
              </div>
            </div>
            {project.isEligible === true && (
              <span className="text-[12px] font-['Inter:Bold',sans-serif] font-bold text-[#059669] bg-[rgba(5,150,105,0.08)] px-[8px] py-[3px] rounded-full">
                {L("Eligible")} ✓
              </span>
            )}
          </div>

          {/* Application summary */}
          <div className="bg-white border border-[#e8eaf0] rounded-[14px] p-[18px] flex flex-col gap-[12px]">
            <SectionLabel>{L("Your answers")}</SectionLabel>
            <div>
              <p className="text-[11px] font-['Inter:Regular',sans-serif] text-[#94a3b8] mb-[3px]">{L("Motivation")}</p>
              <p className="text-[13px] font-['Inter:Regular',sans-serif] text-[#64748b] italic leading-[1.6] break-words whitespace-pre-wrap">
                {applicationData.motivation}
              </p>
            </div>
            <div className="h-px bg-[#f1f3fa]" />
            <div>
              <p className="text-[11px] font-['Inter:Regular',sans-serif] text-[#94a3b8] mb-[3px]">{L("Availability")}</p>
              <p className="text-[13px] font-['Inter:Semi_Bold',sans-serif] font-semibold text-[#0a0b14]">{L("{n} h / week", { n: applicationData.availability === "16" ? "16+" : applicationData.availability })}</p>
            </div>
            {applicationData.experience && (
              <>
                <div className="h-px bg-[#f1f3fa]" />
                <div>
                  <p className="text-[11px] text-[#94a3b8] mb-[3px]">{L("Relevant experience or prior work")}</p>
                  <p className="text-[13px] text-[#0a0b14] break-words whitespace-pre-wrap">{applicationData.experience}</p>
                </div>
              </>
            )}
          </div>

          <div className="flex items-center gap-[10px]">
            <button
              onClick={onBack}
              className="px-[20px] py-[11px] rounded-[11px] text-[13px] font-['Inter:Medium',sans-serif] font-medium text-[#64748b] bg-white border border-[#e8eaf0] hover:bg-[#f8f9fd] transition-all"
            >
              {L("Edit application")}
            </button>
            <button
              onClick={handleConfirm}
              disabled={submitting}
              className="flex-1 flex items-center justify-center gap-[8px] py-[11px] rounded-[11px] text-[14px] font-['Inter:Semi_Bold',sans-serif] font-semibold text-white shadow-[0_4px_16px_rgba(59,139,255,0.3)] hover:shadow-[0_6px_20px_rgba(59,139,255,0.4)] transition-all disabled:opacity-70"
              style={{ background: "linear-gradient(135deg,#3b8bff,#7c3aed)" }}
            >
              {submitting && (
                <svg aria-hidden="true" focusable="false" className="animate-spin" width="13" height="13" viewBox="0 0 13 13" fill="none">
                  <circle cx="6.5" cy="6.5" r="5" stroke="rgba(255,255,255,0.3)" strokeWidth="2" />
                  <path d="M6.5 1.5C9.8 1.5 12.5 4.2 12.5 7" stroke="white" strokeWidth="2" strokeLinecap="round" />
                </svg>
              )}
              {submitting ? L("Submitting…") : L("Submit Application")}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
// ═══════════════════════════════════════════════════════════════════════════════
// APPLICATION STATUS SCREEN
// ═══════════════════════════════════════════════════════════════════════════════
function AppStatusScreen({ project, status, application = null, onWithdraw, onBack }) {
  const { L } = useProjectsText();
  // Dates come from the application record the server returned; a step the
  // server has not dated yet reads "Pending" instead of an invented date.
  const formatStepDate = (value) => {
    if (!value) return null;
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? null : date.toLocaleDateString(dateLocale(), { day: "numeric", month: "short", year: "numeric" });
  };
  const submittedAt = formatStepDate(application?.submitted_at ?? application?.created_at);
  const reviewedAt = formatStepDate(application?.reviewed_at);
  const decidedAt = formatStepDate(application?.decided_at ?? application?.decision_at);
  const timeline = [
    { label: L("Application submitted"), date: submittedAt ?? L("Pending"), done: true, active: false },
    {
      label: L("Under review"),
      date: status !== "Submitted" ? reviewedAt ?? L("Pending") : L("Pending"),
      done: status !== "Submitted",
      active: status === "Under Review",
    },
    {
      label: L("Decision"),
      date: ["Accepted", "Rejected"].includes(status) ? decidedAt ?? L("Pending") : L("Pending"),
      done: ["Accepted", "Rejected"].includes(status),
      active: false,
    },
    { label: L("Project start"), date: project.startDate, done: false, active: false },
  ];
  return (
    <div className="flex flex-col h-full overflow-hidden">
      <div className="bg-white border-b border-[#e8eaf0] px-[32px] max-sm:px-[16px] py-[16px] shrink-0">
        <button
          onClick={onBack}
          className="flex items-center gap-[5px] text-[12px] font-['Inter:Medium',sans-serif] font-medium text-[#94a3b8] hover:text-[#3b8bff] transition-colors mb-[6px]"
        >
          <svg aria-hidden="true" focusable="false" width="12" height="12" viewBox="0 0 12 12" fill="none">
            <path
              d="M8 2L4 6l4 4"
              stroke="currentColor"
              strokeWidth="1.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          {L("Projects")}
        </button>
        <div className="flex items-center justify-between">
          <h2 className="font-['Inter:Bold',sans-serif] font-bold text-[18px] text-[#0a0b14]">{L("Application Status")}</h2>
          <StatusPill status={status} />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-[32px] max-sm:px-[16px] py-[24px]">
        <div className="max-w-[600px] flex flex-col gap-[20px]">
          {/* Status hero */}
          {status === "Submitted" && (
            <div className="bg-[rgba(59,139,255,0.05)] border border-[rgba(59,139,255,0.15)] rounded-[16px] p-[22px] flex items-start gap-[14px]">
              <div>
                <h3 className="font-['Inter:Bold',sans-serif] font-bold text-[15px] text-[#3b8bff] mb-[4px]">
                  {L("Application submitted successfully")}
                </h3>
                <p className="text-[13px] font-['Inter:Regular',sans-serif] text-[#64748b] leading-[1.6]">
                  {L("Your application has been received. The project owner at {sponsor} will review it and respond before the project start date.", { sponsor: project.sponsor })}
                </p>
              </div>
            </div>
          )}
          {status === "Accepted" && (
            <div
              className="relative overflow-hidden rounded-[16px] p-[22px]"
              style={{ background: "linear-gradient(130deg,#0d0f24,#1a1d40)" }}
            >
              <div
                className="absolute -top-6 right-0 w-32 h-32 rounded-full opacity-15 pointer-events-none"
                style={{ background: "radial-gradient(circle,#059669,transparent 70%)" }}
              />
              <div className="relative flex items-start gap-[14px]">
                <div>
                  <h3 className="font-['Inter:Bold',sans-serif] font-bold text-[15px] text-[#34d399] mb-[4px]">
                    {L("Congratulations, you've been accepted!")}
                  </h3>
                  <p className="text-[13px] font-['Inter:Regular',sans-serif] text-[rgba(255,255,255,0.6)] leading-[1.6]">
                    {L("Your application was approved by {sponsor}. The project starts on {date}. Check your notifications for onboarding details.", { sponsor: project.sponsor, date: project.startDate })}
                  </p>
                </div>
              </div>
            </div>
          )}
          {status === "Rejected" && (
            <div className="bg-[rgba(239,68,68,0.05)] border border-[rgba(239,68,68,0.15)] rounded-[16px] p-[22px] flex items-start gap-[14px]">
              <div>
                <h3 className="font-['Inter:Bold',sans-serif] font-bold text-[15px] text-[#ef4444] mb-[4px]">
                  {L("Application not accepted this time")}
                </h3>
                <p className="text-[13px] font-['Inter:Regular',sans-serif] text-[#64748b] leading-[1.6]">
                  {L("The project team reviewed all applications and selected candidates with stronger relevant experience for the available spots. Your profile and roadmap remain unchanged.")}
                </p>
              </div>
            </div>
          )}
          {status === "Under Review" && (
            <div className="bg-[rgba(245,158,11,0.05)] border border-[rgba(245,158,11,0.15)] rounded-[16px] p-[22px] flex items-start gap-[14px]">
              <div>
                <h3 className="font-['Inter:Bold',sans-serif] font-bold text-[15px] text-[#f59e0b] mb-[4px]">
                  {L("Your application is under review")}
                </h3>
                <p className="text-[13px] font-['Inter:Regular',sans-serif] text-[#64748b] leading-[1.6]">
                  {L("The {sponsor} team is reviewing your application. You will be notified when a decision is made.", { sponsor: project.sponsor })}
                </p>
              </div>
            </div>
          )}

          {/* Project */}
          <div className="bg-white border border-[#e8eaf0] rounded-[12px] p-[16px] flex items-center gap-[12px]">
            <div className="flex-1 min-w-0">
              <p className="font-['Inter:Semi_Bold',sans-serif] font-semibold text-[13px] text-[#0a0b14] truncate">
                {project.title}
              </p>
              <p className="text-[11px] font-['Inter:Regular',sans-serif] text-[#94a3b8]">
                {L(project.type)} · {durationText(L, project)} · {L(project.sponsor)}
              </p>
            </div>
            <div className="text-[11px] font-['Inter:Regular',sans-serif] text-[#94a3b8] shrink-0">
              {application?.id ?? application?.application_id ? `Ref #${application?.id ?? application?.application_id}` : null}
            </div>
          </div>

          {/* Timeline */}
          <div>
            <SectionLabel>{L("Application timeline")}</SectionLabel>
            <div className="flex flex-col gap-[0]">
              {timeline.map((step, i) => (
                <div key={step.label} className="flex items-start gap-[14px]">
                  <div className="flex flex-col items-center shrink-0">
                    <div
                      className={`w-[20px] h-[20px] rounded-full flex items-center justify-center border-2 ${step.done ? "border-[#059669] bg-[#059669]" : step.active ? "border-[#f59e0b] bg-[rgba(245,158,11,0.1)]" : "border-[#e2e5ef] bg-white"}`}
                    >
                      {step.done ? (
                        <svg aria-hidden="true" focusable="false" width="9" height="9" viewBox="0 0 9 9" fill="none">
                          <path
                            d="M1.5 4.5l2 2L7.5 2"
                            stroke="white"
                            strokeWidth="1.3"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </svg>
                      ) : step.active ? (
                        <span className="w-[6px] h-[6px] rounded-full bg-[#f59e0b]" />
                      ) : (
                        <span className="w-[6px] h-[6px] rounded-full bg-[#e2e5ef]" />
                      )}
                    </div>
                    {i < timeline.length - 1 && (
                      <div className={`w-[2px] h-[28px] ${step.done ? "bg-[#059669]" : "bg-[#e2e5ef]"}`} />
                    )}
                  </div>
                  <div className="pb-[16px] flex-1">
                    <p
                      className={`text-[12px] font-['Inter:Semi_Bold',sans-serif] font-semibold ${step.done ? "text-[#0a0b14]" : step.active ? "text-[#f59e0b]" : "text-[#94a3b8]"}`}
                    >
                      {step.label}
                    </p>
                    <p className="text-[11px] font-['Inter:Regular',sans-serif] text-[#94a3b8]">{step.date}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Actions */}
          {(status === "Submitted" || status === "Under Review") && (
            <div className="bg-[#f8f9fd] border border-[#eef0f8] rounded-[12px] p-[16px] flex items-center justify-between">
              <div>
                <p className="text-[12px] font-['Inter:Semi_Bold',sans-serif] font-semibold text-[#0a0b14] mb-[2px]">
                  {L("Withdraw application")}
                </p>
                <p className="text-[11px] font-['Inter:Regular',sans-serif] text-[#94a3b8]">
                  {L("You can withdraw while the application is under review")}
                </p>
              </div>
              <button
                onClick={onWithdraw}
                className="px-[14px] py-[8px] rounded-[9px] text-[12px] font-['Inter:Medium',sans-serif] font-medium text-[#ef4444] border border-[rgba(239,68,68,0.25)] bg-[rgba(239,68,68,0.05)] hover:bg-[rgba(239,68,68,0.1)] transition-all"
              >
                {L("Withdraw")}
              </button>
            </div>
          )}
          {status === "Rejected" && (
            <button
              onClick={onBack}
              className="flex items-center justify-center gap-[6px] w-full py-[11px] rounded-[11px] text-[13px] font-['Inter:Semi_Bold',sans-serif] font-semibold text-white"
              style={{ background: "linear-gradient(135deg,#3b8bff,#7c3aed)" }}
            >
              {L("Browse other projects")}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
// ═══════════════════════════════════════════════════════════════════════════════
// WITHDRAWAL CONFIRM
// ═══════════════════════════════════════════════════════════════════════════════
function WithdrawConfirmScreen({ project, onConfirm, onCancel }) {
  const { L } = useProjectsText();
  const [reason, setReason] = useState("");
  const [confirming, setConfirming] = useState(false);
  const [withdrawError, setWithdrawError] = useState("");
  async function handleConfirm() {
    const applicationId = project?.application_id ?? project?.applicationId;
    if (!applicationId || confirming) {
      setWithdrawError(L("The server did not provide the current application ID. No application was withdrawn."));
      return;
    }
    setConfirming(true);
    setWithdrawError("");
    try {
      await withdrawApplication(applicationId);
      onConfirm();
    } catch (error) {
      setWithdrawError(error?.message || L("Unable to withdraw the application from the server."));
    } finally {
      setConfirming(false);
    }
  }
  return (
    <div className="flex flex-col h-full overflow-hidden items-center justify-center px-[32px] max-sm:px-[16px] py-[32px]">
      <div className="max-w-[480px] w-full bg-white border border-[#e8eaf0] rounded-[20px] overflow-hidden">
        {withdrawError && <div role="alert" className="m-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">{withdrawError}</div>}
        <div className="h-[4px] bg-[#ef4444]" />
        <div className="p-[28px] flex flex-col gap-[18px]">
          <div className="flex items-start gap-[12px]">
            <div>
              <h3 className="font-['Inter:Bold',sans-serif] font-bold text-[17px] text-[#0a0b14] mb-[4px]">
                {L("Withdraw your application?")}
              </h3>
              <p className="text-[13px] font-['Inter:Regular',sans-serif] text-[#64748b] leading-[1.6]">
                {L("You are withdrawing your application to {title}. This action will be recorded and you will need to re-apply if you change your mind (subject to availability).", { title: project.title })}
              </p>
            </div>
          </div>

          <div>
            <label className="block text-[12px] font-['Inter:Semi_Bold',sans-serif] font-semibold text-[#0a0b14] mb-[6px]">
              {L("Reason for withdrawal")} <span className="text-[#94a3b8] font-normal">{L("(optional)")}</span>
            </label>
            <select
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="w-full h-[40px] px-[12px] bg-[#f8f9fd] border border-[#eef0f8] rounded-[9px] text-[13px] max-sm:text-[16px] font-['Inter:Regular',sans-serif] text-[#0a0b14] focus:outline-none focus:border-[#3b8bff] transition-colors cursor-pointer"
            >
              <option value="">{L("Select a reason…")}</option>
              <option value="schedule">{L("Schedule conflict")}</option>
              <option value="scope">{L("Project scope changed")}</option>
              <option value="found-other">{L("Found a more suitable project")}</option>
              <option value="not-ready">{L("Not ready for this project yet")}</option>
              <option value="other">{L("Other")}</option>
            </select>
          </div>

          <div className="flex items-center gap-[8px]">
            <button
              onClick={onCancel}
              className="flex-1 py-[10px] rounded-[10px] text-[13px] font-['Inter:Medium',sans-serif] font-medium text-[#64748b] bg-[#f1f3fa] border border-[#e8eaf0] hover:bg-[#e8eaf0] transition-all"
            >
              {L("Keep application")}
            </button>
            <button
              onClick={handleConfirm}
              disabled={confirming}
              className="flex-1 flex items-center justify-center gap-[6px] py-[10px] rounded-[10px] text-[13px] font-['Inter:Semi_Bold',sans-serif] font-semibold text-white bg-[#ef4444] hover:bg-[#dc2626] transition-all disabled:opacity-70"
            >
              {confirming && (
                <svg aria-hidden="true" focusable="false" className="animate-spin" width="11" height="11" viewBox="0 0 11 11" fill="none">
                  <circle cx="5.5" cy="5.5" r="4" stroke="rgba(255,255,255,0.3)" strokeWidth="2" />
                  <path d="M5.5 1.5C8 1.5 10.5 3.8 10.5 6" stroke="white" strokeWidth="2" strokeLinecap="round" />
                </svg>
              )}
              {confirming ? L("Withdrawing…") : L("Confirm Withdrawal")}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
// ═══════════════════════════════════════════════════════════════════════════════
// WITHDRAWN STATE
// ═══════════════════════════════════════════════════════════════════════════════
function WithdrawnScreen({ project, onBack }) {
  const { L } = useProjectsText();
  // The moment this screen opens is the moment the server confirmed the withdrawal.
  const [withdrawnAt] = useState(() =>
    new Date().toLocaleString(dateLocale(), { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })
  );
  return (
    <div className="flex flex-col h-full overflow-hidden items-center justify-center px-[32px] max-sm:px-[16px] py-[32px]">
      <div className="max-w-[520px] w-full flex flex-col items-center text-center gap-[20px]">
        <div>
          <h3 className="font-['Inter:Bold',sans-serif] font-bold text-[20px] text-[#0a0b14] mb-[6px]">
            {L("Application withdrawn")}
          </h3>
          <p className="text-[13px] font-['Inter:Regular',sans-serif] text-[#64748b] leading-[1.7]">
            {L("Your application to {title} has been withdrawn.", { title: project.title })} {L("This has been recorded on {date}.", { date: withdrawnAt })} {L("You may re-apply if spots become available before the deadline.")}
          </p>
        </div>
        <div className="flex items-center gap-[6px]">
          <button
            onClick={onBack}
            className="flex items-center justify-center gap-[6px] px-[20px] py-[10px] rounded-[11px] text-[13px] font-['Inter:Semi_Bold',sans-serif] font-semibold text-white"
            style={{ background: "linear-gradient(135deg,#3b8bff,#7c3aed)" }}
          >
            {L("Browse more projects")}
          </button>
          <button
            onClick={onBack}
            className="px-[16px] py-[10px] rounded-[11px] text-[13px] font-['Inter:Medium',sans-serif] font-medium text-[#64748b] bg-white border border-[#e8eaf0] hover:bg-[#f8f9fd] transition-all"
          >
            {L("View project")}
          </button>
        </div>
      </div>
    </div>
  );
}
// ═══════════════════════════════════════════════════════════════════════════════
// FAILURE STATES
// ═══════════════════════════════════════════════════════════════════════════════
// eslint-disable-next-line no-unused-vars -- retained Vercel page variant
function IneligibleScreen({ project, onBack }) {
  const { L } = useProjectsText();
  return (
    <div className="flex flex-col h-full overflow-hidden items-center justify-center px-[32px] max-sm:px-[16px] py-[32px]">
      <div className="max-w-[560px] w-full bg-white border border-[rgba(239,68,68,0.2)] rounded-[20px] overflow-hidden">
        <div className="h-[4px] bg-[#ef4444]" />
        <div className="p-[28px] flex flex-col gap-[18px]">
          <div className="flex items-start gap-[12px]">
            <div>
              <h3 className="font-['Inter:Bold',sans-serif] font-bold text-[17px] text-[#ef4444] mb-[4px]">
                {L("Not eligible for this project")}
              </h3>
              <p className="text-[13px] font-['Inter:Regular',sans-serif] text-[#64748b] leading-[1.65]">
                Your current skill levels do not meet the minimum requirements for{" "}
                <strong className="font-['Inter:Semi_Bold',sans-serif] text-[#0a0b14]">{project.title}</strong>. No
                application has been submitted.
              </p>
            </div>
          </div>
          <div className="bg-[rgba(239,68,68,0.03)] border border-[rgba(239,68,68,0.1)] rounded-[10px] p-[14px]">
            <p className="text-[11px] font-['Inter:Semi_Bold',sans-serif] font-semibold text-[#94a3b8] uppercase tracking-wide mb-[8px]">
              {L("Unmet requirements")}
            </p>
            {project.requirements
              .filter((r) => r.yourLevel < r.minLevel)
              .map((r) => (
                <div
                  key={r.skillName}
                  className="flex items-center justify-between py-[5px] border-b border-[rgba(239,68,68,0.06)] last:border-0"
                >
                  <div className="flex items-center gap-[7px]">
                    <span className="w-[5px] h-[5px] rounded-full bg-[#ef4444] shrink-0" />
                    <span className="text-[12px] font-['Inter:Medium',sans-serif] font-medium text-[#0a0b14]">
                      {r.skillName}
                    </span>
                  </div>
                  <span className="text-[11px] font-['Inter:Regular',sans-serif] text-[#94a3b8]">
                    L{r.yourLevel} / required L{r.minLevel}
                  </span>
                </div>
              ))}
          </div>
          <div className="flex items-center gap-[8px]">
            <button
              onClick={onBack}
              className="flex-1 py-[10px] rounded-[10px] text-[13px] font-['Inter:Semi_Bold',sans-serif] font-semibold text-white"
              style={{ background: "linear-gradient(135deg,#3b8bff,#7c3aed)" }}
            >
              View Career Roadmap →
            </button>
            <button
              onClick={onBack}
              className="px-[16px] py-[10px] rounded-[10px] text-[13px] font-['Inter:Medium',sans-serif] font-medium text-[#64748b] bg-[#f1f3fa] hover:bg-[#e8eaf0] transition-all"
            >
              {L("Browse projects")}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
// eslint-disable-next-line no-unused-vars -- retained Vercel page variant
function DuplicateScreen({ project, onViewStatus, onBack }) {
  const { L } = useProjectsText();
  return (
    <div className="flex flex-col h-full overflow-hidden items-center justify-center px-[32px] max-sm:px-[16px] py-[32px]">
      <div className="max-w-[520px] w-full bg-white border border-[rgba(245,158,11,0.25)] rounded-[20px] overflow-hidden">
        <div className="h-[4px] bg-[#f59e0b]" />
        <div className="p-[28px] flex flex-col gap-[18px]">
          <div className="flex items-start gap-[12px]">
            <div>
              <h3 className="font-['Inter:Bold',sans-serif] font-bold text-[17px] text-[#f59e0b] mb-[4px]">
                {L("You already have an active application")}
              </h3>
              <p className="text-[13px] font-['Inter:Regular',sans-serif] text-[#64748b] leading-[1.65]">
                A duplicate application cannot be created. Your existing active application to{" "}
                <strong className="font-['Inter:Semi_Bold',sans-serif] text-[#0a0b14]">{project.title}</strong> is still
                open.
              </p>
            </div>
          </div>
          <div className="bg-[rgba(245,158,11,0.05)] border border-[rgba(245,158,11,0.15)] rounded-[10px] p-[14px] flex items-center justify-between">
            <div>
              <p className="text-[12px] font-['Inter:Semi_Bold',sans-serif] font-semibold text-[#0a0b14] mb-[1px]">
                {project.application_id ? L("Application #{id}", { id: project.application_id }) : L("Active application")}
              </p>
              <p className="text-[11px] font-['Inter:Regular',sans-serif] text-[#94a3b8]">
                {L("Under Review")}
              </p>
            </div>
            <StatusPill status={L("Under Review")} />
          </div>
          <div className="flex items-center gap-[8px]">
            <button
              onClick={onViewStatus}
              className="flex-1 py-[10px] rounded-[10px] text-[13px] font-['Inter:Semi_Bold',sans-serif] font-semibold text-white"
              style={{ background: "linear-gradient(135deg,#3b8bff,#7c3aed)" }}
            >
              View existing application →
            </button>
            <button
              onClick={onBack}
              className="px-[16px] py-[10px] rounded-[10px] text-[13px] font-['Inter:Medium',sans-serif] font-medium text-[#64748b] bg-[#f1f3fa] hover:bg-[#e8eaf0] transition-all"
            >
              {L("Back")}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
// eslint-disable-next-line no-unused-vars -- retained Vercel page variant
function ExpiredFullScreen({ project, variant, onBack }) {
  const { L } = useProjectsText();
  const isExpired = variant === "expired";
  return (
    <div className="flex flex-col h-full overflow-hidden items-center justify-center px-[32px] max-sm:px-[16px] py-[32px]">
      <div className="max-w-[520px] w-full bg-white border border-[#e8eaf0] rounded-[20px] overflow-hidden">
        <div className="h-[4px] bg-[#94a3b8]" />
        <div className="p-[28px] flex flex-col gap-[18px]">
          <div className="flex items-start gap-[12px]">
            <div>
              <h3 className="font-['Inter:Bold',sans-serif] font-bold text-[17px] text-[#64748b] mb-[4px]">
                {isExpired ? L("Application period has closed") : L("Project is fully booked")}
              </h3>
              <p className="text-[13px] font-['Inter:Regular',sans-serif] text-[#64748b] leading-[1.65]">
                {isExpired
                  ? `The application deadline for ${project.title} passed on ${project.deadline}. This project is no longer accepting applications.`
                  : `All ${project.totalSpots} spots for ${project.title} have been filled. No further applications are being accepted.`}
              </p>
            </div>
          </div>
          <div className="bg-[#f8f9fd] border border-[#eef0f8] rounded-[10px] px-[14px] py-[10px] flex items-center justify-between text-[12px]">
            <span className="font-['Inter:Regular',sans-serif] text-[#94a3b8]">
              {isExpired ? L("Deadline") : L("Capacity")}
            </span>
            <span className="font-['Inter:Semi_Bold',sans-serif] font-semibold text-[#64748b]">
              {isExpired ? project.deadline : `${project.totalSpots}/${project.totalSpots} spots taken`}
            </span>
          </div>
          <div className="flex flex-col gap-[6px]">
            <button
              onClick={onBack}
              className="w-full py-[10px] rounded-[10px] text-[13px] font-['Inter:Semi_Bold',sans-serif] font-semibold text-white"
              style={{ background: "linear-gradient(135deg,#3b8bff,#7c3aed)" }}
            >
              {L("Browse other projects")}
            </button>
            <p className="text-[11px] font-['Inter:Regular',sans-serif] text-[#94a3b8] text-center">
              {L("Similar projects may be available — check the projects list")}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
// ═══════════════════════════════════════════════════════════════════════════════
// MAIN COMPONENT
// ═══════════════════════════════════════════════════════════════════════════════

export default function ProjectDetailsView({ projectId, onBack }) {
  const { L, lang } = useProjectsText();
  const loadedId = useRef(null);
  const [rawProject, setRawProject] = useState(null);
  const [loadingProject, setLoadingProject] = useState(true);
  const [loadError, setLoadError] = useState("");
  // lang: normalizeProject picks the shown texts.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const project = useMemo(() => rawProject ? normalizeProject(rawProject) : null, [rawProject, lang]);
  useEffect(() => {
    let active = true;
    if (!projectId) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- reset missing-id error
      setLoadError(L("No project was selected for details."));
      setLoadingProject(false);
      return () => { active = false; };
    }
    // Same project again (language switch): refresh quietly, so the screen and
    // anything typed on it stay mounted.
    const quiet = loadedId.current === projectId;
    if (!quiet) setLoadingProject(true);
    setLoadError("");
    getProject(projectId).then((data) => {
      if (!active) return;
      loadedId.current = projectId;
      setRawProject(data);
    }).catch((error) => {
      if (active && !quiet) setLoadError(error?.message || L("Unable to load project details from the server."));
    }).finally(() => { if (active) setLoadingProject(false); });
    return () => { active = false; };
  }, [projectId, lang]);
  const [screen, setScreen] = useState("details");
  const [appStatus, setAppStatus] = useState("Submitted");
  const [applicationData, setApplicationData] = useState({});
  const [activeApplicationId, setActiveApplicationId] = useState(null);
  const [submittedApplication, setSubmittedApplication] = useState(null);
  const [recommendation, setRecommendation] = useState(null);
  const attempts = useRef(new Map());
  const [recState, setRecState] = useState("default");
  const [feedbackError, setFeedbackError] = useState("");
  useEffect(() => {
    let active = true;
    getRecommendations({ page: 1, perPage: 50 }).then((payload) => {
      const value = unwrapApiData(payload);
      const rows = Array.isArray(value) ? value : Array.isArray(value?.data) ? value.data : Array.isArray(value?.recommendations) ? value.recommendations : [];
      const match = rows.find((row) => String(row.project_id ?? row.project?.id ?? row.project?.project_id ?? "") === String(projectId));
      if (!active || !match) return;
      const next = normalizeRecommendation({ ...match, id: match.id ?? match.recommendation_id });
      setRecommendation(next);
      if (next.saved === true) setRecState("saved");
    }).catch(() => { if (active) setRecommendation(null); });
    return () => { active = false; };
  }, [projectId]);
  const handleRecommendationAction = async (action) => {
    // There is no unsave event, so Undo after Save only resets the buttons.
    if (action === "default" && recState === "saved") { setRecState("default"); return; }
    if (!recommendation?.id) { setFeedbackError(L("No recommendation record exists for this project on the server. The change was not saved.")); return; }
    setFeedbackError("");
    try {
      // "Not relevant" is left out until the API has an event for it (plan-US-REC-03 §4.5).
      const eventType = action === "saved" ? "save" : action === "default" ? "restore" : "hide";
      const attemptKey = `${recommendation.id}:${eventType}`;
      const attempt = attempts.current.get(attemptKey) || newEventAttempt(eventType);
      attempts.current.set(attemptKey, attempt);
      await sendRecommendationEvent(recommendation, eventType, { attempt });
      // Hide and restore can repeat; a second Save is still the same save.
      if (eventType !== "save") attempts.current.delete(attemptKey);
      setRecState(action);
    } catch (error) { setFeedbackError(error?.message || L("Unable to save your recommendation feedback.")); }
  };
  const renderContent = () => {
    switch (screen) {
      case "details":
        return (
          <DetailsScreen
            project={project}
            onApply={() => setScreen("apply-form")}
            onBack={onBack}
            recState={recState}
            onRecAction={handleRecommendationAction}
          />
        );
      case "apply-form":
        return (
          <ApplyFormScreen
            project={project}
            initial={applicationData}
            onSubmit={(answers) => { setApplicationData(answers); setScreen("apply-confirm"); }}
            onBack={() => setScreen("details")}
          />
        );
      case "apply-confirm":
        return (
          <ApplyConfirmScreen
            project={project}
            applicationData={applicationData}
            onConfirm={(application) => {
              setActiveApplicationId(application?.id ?? application?.application_id ?? application?.application?.id ?? null);
              setSubmittedApplication(application?.application ?? application ?? null);
              setScreen("app-status");
              setAppStatus(applicationStatusLabel(application?.status));
            }}
            onBack={() => setScreen("apply-form")}
          />
        );
      case "app-status":
        return (
          <AppStatusScreen
            project={project}
            status={appStatus}
            application={submittedApplication}
            onWithdraw={() => setScreen("withdraw-confirm")}
            onBack={() => setScreen("details")}
          />
        );
      case "withdraw-confirm":
        return (
          <WithdrawConfirmScreen
            project={{ ...project, application_id: activeApplicationId ?? project.application_id }}
            onConfirm={() => setScreen("withdrawn")}
            onCancel={() => setScreen("app-status")}
          />
        );
      case "withdrawn":
        return <WithdrawnScreen project={project} onBack={() => setScreen("details")} />;
      default:
        return null;
    }
  };
  if (loadingProject) return <div role="status" className="p-8 text-sm text-slate-600">{L("Loading project details…")}</div>;
  if (loadError || !project) return <div className="p-8" role="alert"><p className="mb-3 text-sm text-red-700">{loadError || L("The service did not return project details.")}</p><button className="rounded-lg border px-4 py-2" onClick={onBack}>{L("Back to Projects")}</button></div>;
  return (
    <div className="flex flex-col h-full overflow-hidden bg-[#f1f3fa]">
      {feedbackError && <p role="alert" className="px-4 py-2 text-sm text-red-700 bg-red-50">{feedbackError}</p>}
      <div className="flex-1 overflow-hidden bg-[#f1f3fa]">{renderContent()}</div>

   </div>
  );
}
