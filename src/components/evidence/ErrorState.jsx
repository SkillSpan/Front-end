import { AlertTriangle } from "lucide-react";
import { useUiText } from "../../i18n/useUiText";

export default function ErrorState({ onRetry = () => {}, onContactSupport = () => {} }) {
  const { L } = useUiText();
  return <div><div className="flex items-center justify-center px-5 py-16"><div className="w-full max-w-[430px] text-center"><div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl border border-[#fecdca] bg-[#fef3f2] text-[#b42318]"><AlertTriangle size={26}/></div><p className="figma-eyebrow">{L("Something went wrong")}</p><h1 className="mt-2 text-xl font-bold tracking-tight text-[#101828]">{L("Couldn't load your evidence.")}</h1><p className="mx-auto mt-2 max-w-[360px] text-sm leading-6 text-[#667085]">{L("This could be a network issue, or the server may be temporarily unavailable.")}</p><div className="mt-7 flex flex-wrap justify-center gap-2.5"><button type="button" onClick={onRetry} className="figma-btn-primary">{L("Try again")}</button><button type="button" onClick={onContactSupport} className="figma-btn-secondary">{L("Contact support")}</button></div></div></div></div>;
}
