import { AlertTriangle, Check, HelpCircle, Sparkles } from "lucide-react";
import { SectionLabel } from "./Shared";
import { L } from "../../i18n/useUiText";

function textList(value) {
  return Array.isArray(value) ? value.map((item) => String(item || "").trim()).filter(Boolean) : [];
}

// AI (or rule-based) analysis of a GitHub repository attached to the evidence.
// Rendered inside EvidenceDetail, under the learner's own description.
export default function EvidenceAnalysis({ analysis }) {
  if (!analysis || typeof analysis !== "object") return null;

  const summary = String(analysis.summary || "").trim();
  const stack = textList(analysis.tech_stack);
  const strengths = textList(analysis.strengths);
  const concerns = textList(analysis.concerns);
  const questions = textList(analysis.questions);
  const repo = analysis.repo && typeof analysis.repo === "object" ? analysis.repo : null;

  if (!summary && stack.length === 0 && strengths.length === 0 && concerns.length === 0 && questions.length === 0) {
    return null;
  }

  return (
    <div className="mt-7 border-t border-[#f0f2f5] pt-5" data-testid="evidence-ai-analysis">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5">
          <Sparkles size={13} className="text-[#2f5bea]" aria-hidden="true" />
          <SectionLabel>{L("AI project analysis")}</SectionLabel>
        </span>
        {repo?.full_name ? (
          <span className="rounded-full border border-[#e4e7ec] bg-[#f9fafb] px-2 py-0.5 text-[11px] font-medium text-[#475467]">
            {repo.full_name}
            {repo.stars > 0 ? ` · ★ ${repo.stars}` : ""}
          </span>
        ) : null}
      </div>

      {summary ? (
        <p className="m-0 text-sm leading-6 text-[#344054]">{summary}</p>
      ) : null}

      {stack.length > 0 ? (
        <div className="mt-4">
          <SectionLabel>{L("Tech stack")}</SectionLabel>
          <div className="flex flex-wrap gap-1.5">
            {stack.map((item) => (
              <span
                key={item}
                className="rounded-full border border-[#d1e0ff] bg-[#eff4ff] px-2.5 py-0.5 text-[11px] font-semibold text-[#1849a9]"
              >
                {item}
              </span>
            ))}
          </div>
        </div>
      ) : null}

      {strengths.length > 0 || concerns.length > 0 ? (
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {strengths.length > 0 ? (
            <div className="rounded-lg border border-[#d5f0e0] bg-[#f3fbf6] p-3">
              <p className="m-0 mb-2 text-[11px] font-bold uppercase tracking-[.08em] text-[#087443]">
                {L("Strengths")}
              </p>
              <ul className="m-0 list-none space-y-1.5 p-0">
                {strengths.map((item) => (
                  <li key={item} className="flex gap-1.5 text-xs leading-5 text-[#344054]">
                    <Check size={13} className="mt-0.5 shrink-0 text-[#12b76a]" aria-hidden="true" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
          {concerns.length > 0 ? (
            <div className="rounded-lg border border-[#fde3c4] bg-[#fffaf2] p-3">
              <p className="m-0 mb-2 text-[11px] font-bold uppercase tracking-[.08em] text-[#b54708]">
                {L("Concerns")}
              </p>
              <ul className="m-0 list-none space-y-1.5 p-0">
                {concerns.map((item) => (
                  <li key={item} className="flex gap-1.5 text-xs leading-5 text-[#344054]">
                    <AlertTriangle size={13} className="mt-0.5 shrink-0 text-[#f79009]" aria-hidden="true" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>
      ) : null}

      {questions.length > 0 ? (
        <div className="mt-4">
          <p className="m-0 mb-2 inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[.08em] text-[#475467]">
            <HelpCircle size={13} aria-hidden="true" />
            {L("Questions to ask about this project")}
          </p>
          <ol className="m-0 list-none space-y-2 p-0">
            {questions.map((item, index) => (
              <li key={item} className="flex gap-2 text-xs leading-5 text-[#344054]">
                <span className="mt-0.5 inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[#eff4ff] text-[10px] font-bold text-[#2f5bea]">
                  {index + 1}
                </span>
                <span>{item}</span>
              </li>
            ))}
          </ol>
        </div>
      ) : null}
    </div>
  );
}
