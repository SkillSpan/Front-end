import { useState } from "react";
import { Plus, RotateCcw, Search } from "lucide-react";
import { fmt, truncate } from "./lib/evidenceMeta";
import { SkillIcon, StatusBadge, TypeBadge } from "./Shared";
import { useUiText } from "../../i18n/useUiText";

const TABS = [
  { key: "all", label: "All" },
  { key: "pending", label: "Pending" },
  { key: "approved", label: "Approved" },
  { key: "rejected", label: "Rejected" },
  { key: "revision", label: "Revision" },
];

const CARD_TONE = {
  pending: "border-[#f2dfaa] bg-[#fffdf7]",
  approved: "border-[#c8ead8] bg-[#fbfffc]",
  rejected: "border-[#f0caca] bg-[#fffafa]",
  revision: "border-[#ded4f4] bg-[#fdfbff]",
};
const NOTE_TONE = {
  approved: "border-[#cdebdc] bg-[#f0fbf4] text-[#4d7c60]",
  rejected: "border-[#f4d1d1] bg-[#fff6f6] text-[#985050]",
  revision: "border-[#e3daf7] bg-[#faf8ff] text-[#7053a1]",
};

export default function EvidenceStatus({ evidence = [], onAdd = () => {}, onOpen = () => {} }) {
  const { L } = useUiText();
  const [filter, setFilter] = useState("all");
  const [query, setQuery] = useState("");
  const records = Array.isArray(evidence) ? evidence : [];
  const counts = TABS.reduce((acc, tab) => ({ ...acc, [tab.key]: tab.key === "all" ? records.length : records.filter((item) => item.status === tab.key).length }), {});
  const shown = records.filter((item) => (filter === "all" || item.status === filter) && `${item.skill} ${item.type} ${item.description} ${item.url}`.toLowerCase().includes(query.toLowerCase()));

  return <div className="text-[#111827]">
    <div className="mx-auto max-w-[1180px] pb-12">
      <header className="mb-5 flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
        <div className="min-w-[180px] flex-1">
          <h1 className="m-0 text-[20px] font-semibold tracking-[-.025em] text-[#18191f]">{L("Evidence Status")}</h1>
          <p className="m-0 mt-1 text-xs text-[#878b94]">{L("Track review progress for all submitted evidence")}</p>
        </div>
        <button type="button" onClick={() => onAdd()} className="inline-flex h-10 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-[6px] bg-[#315cff] px-3.5 text-xs font-semibold text-white shadow-sm transition hover:bg-[#2348c5] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2f5bea]/40 sm:h-8 sm:text-[11px]"><Plus size={12} />{L("Add Evidence")}</button>
      </header>

      <div className="mb-5 flex flex-col gap-3 border-b border-[#e7e8eb] pb-3 sm:flex-row sm:items-center sm:gap-1.5 sm:pb-2.5">
        <div className="flex min-w-0 flex-wrap items-center gap-1.5" role="tablist" aria-label={L("Evidence status filters")}>
          {TABS.map((tab) => (
            <button key={tab.key} type="button" role="tab" aria-selected={filter === tab.key} onClick={() => setFilter(tab.key)} className={`inline-flex h-9 items-center gap-1 whitespace-nowrap rounded-[6px] px-2.5 text-xs transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2f5bea]/30 sm:h-6 sm:rounded-[4px] sm:text-[11px] ${filter === tab.key ? "border border-[#d7dbe2] bg-white font-semibold text-[#16181d] shadow-[0_1px_2px_rgba(0,0,0,.04)]" : "text-[#8b8f98] hover:bg-white hover:text-[#343740]"}`}>
              {L(tab.label)}
              <span className={`min-w-3.5 rounded-[3px] px-1 text-center text-[11px] ${filter === tab.key ? "bg-[#f0f1f3] text-[#626772]" : "text-[#a1a5ad]"}`}>{counts[tab.key]}</span>
            </button>
          ))}
        </div>
        {/* 16px on phones: iOS zooms the page into any smaller field. */}
        <label className="flex h-11 w-full shrink-0 items-center gap-1.5 rounded-[6px] border border-[#dedfe3] bg-white px-3 text-[#a4a7ae] focus-within:border-[#2f5bea] sm:ms-auto sm:h-6 sm:w-[190px] sm:rounded-[4px] sm:px-2">
          <Search size={12} className="shrink-0" />
          <input aria-label={L("Search evidence")} value={query} onChange={(event) => setQuery(event.target.value)} placeholder={L("Search evidence")} className="w-full min-w-0 bg-transparent text-[16px] text-[#272932] outline-none placeholder:text-[#a4a7ae] sm:text-[11px]" />
        </label>
      </div>

      <p className="m-0 mb-2 text-xs font-semibold text-[#4c5059]">{L("Submitted evidence")} <span className="font-normal text-[#9a9da5]">({shown.length})</span></p>

      <div className="space-y-3">
        {records.length === 0 ? (
          <div className="flex flex-col items-center gap-3 px-5 py-16 text-center">
            <p className="m-0 text-xs text-[#8b8f98]">{L("No evidence submitted yet.")}</p>
            <button type="button" onClick={() => onAdd()} className="figma-btn-primary"><Plus size={14} />{L("Add Evidence")}</button>
          </div>
        ) : shown.length === 0 ? (
          <div className="px-5 py-16 text-center text-xs text-[#8b8f98]">{L("No evidence in this category yet.")}</div>
        ) : shown.map((record) => (
          <article
            key={record.id}
            role="button"
            tabIndex={0}
            onClick={() => onOpen(record.id)}
            onKeyDown={(event) => { if (event.target === event.currentTarget && (event.key === "Enter" || event.key === " ")) { event.preventDefault(); onOpen(record.id); } }}
            className={`group relative rounded-[8px] border px-4 py-3.5 shadow-[0_1px_3px_rgba(16,24,40,.06)] transition hover:-translate-y-px hover:shadow-[0_4px_12px_rgba(16,24,40,.08)] focus-visible:z-10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#2f5bea]/35 sm:px-5 ${CARD_TONE[record.status] || CARD_TONE.revision}`}
          >
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
              <div className="flex min-w-0 flex-1 items-start gap-3">
                <SkillIcon skill={record.skill} size={25} />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <h2 className="m-0 text-[13px] font-semibold text-[#17181d] sm:text-xs"><bdi>{record.skill}</bdi></h2>
                    <TypeBadge type={record.type} />
                  </div>
                  <p dir="auto" className="m-0 mt-1 line-clamp-2 text-xs leading-[18px] text-[#777b84] [overflow-wrap:anywhere] sm:text-[11px] sm:leading-4">{record.description}</p>
                  {record.link ? <a dir="ltr" href={record.link} target="_blank" rel="noreferrer" onClick={(event) => event.stopPropagation()} className="mt-0.5 block truncate text-[11px] text-[#969aa2] hover:text-[#2f5bea] hover:underline rtl:text-right">{record.url}</a> : record.url ? <p dir="ltr" className="m-0 mt-0.5 truncate text-[11px] text-[#969aa2] rtl:text-right">{record.url}</p> : null}
                  {record.reviewNote && <div className={`mt-2 rounded-[3px] border px-2 py-1.5 text-[11px] leading-4 [overflow-wrap:anywhere] ${NOTE_TONE[record.status] || NOTE_TONE.revision}`}><span className="font-semibold">{L("Reviewer note:")} </span><bdi>{truncate(record.reviewNote, 155)}</bdi></div>}
                </div>
              </div>
              <div className="flex shrink-0 flex-wrap items-center gap-x-3 gap-y-1.5 sm:flex-col sm:items-end sm:gap-1 sm:text-end">
                <StatusBadge status={record.status} plain size="sm" />
                {fmt(record.submittedAt) && <p className="m-0 text-[11px] text-[#a1a4ac]">{L("Submitted {date}", { date: fmt(record.submittedAt) })}</p>}
                {fmt(record.reviewedAt) && <p className="m-0 text-[11px] text-[#a1a4ac]">{record.reviewer ? L("Reviewed {date} by {name}", { date: fmt(record.reviewedAt), name: record.reviewer }) : L("Reviewed {date}", { date: fmt(record.reviewedAt) })}</p>}
                {(record.status === "rejected" || record.status === "revision") && <button type="button" onClick={(event) => { event.stopPropagation(); onAdd(record.id); }} className="inline-flex h-10 w-full items-center justify-center gap-1 rounded-[6px] bg-[#315cff] px-2 text-xs font-semibold text-white shadow-sm transition hover:bg-[#2348c5] sm:mt-1 sm:h-auto sm:w-auto sm:rounded-[4px] sm:py-1 sm:text-[11px]"><RotateCcw size={10} />{L("Resubmit Evidence")}</button>}
              </div>
            </div>
          </article>
        ))}
      </div>
    </div>
  </div>;
}
