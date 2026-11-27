"use client";

import { useEffect, useRef, useState } from "react";
import { AlertCircle, ArrowLeft, ArrowRight, BookOpen, Check, CheckCircle2, ChevronDown, Download, ExternalLink, FileSearch, FileText, Globe2, HelpCircle, Loader2, RotateCcw, Search, ShieldCheck, XCircle } from "lucide-react";
import { VerifyPayload } from "./Hero";
import ChatWidget from "./ChatWidget";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
export interface EvidenceSource { title?: string; url: string; relevance?: string; }
export interface ClaimVerdict { claim_text: string; verdict: string; confidence?: number; explanation?: string; key_evidence?: string; sources?: EvidenceSource[]; }
export interface VerificationReport {
  verdicts: ClaimVerdict[];
  claims?: { claim_text: string }[];
  overall_assessment?: { summary?: string; overall_credibility?: number; true_count?: number; false_count?: number; partial_count?: number; unverifiable_count?: number };
  report_files?: { session_id?: string; pdf_url?: string | null; ppt_url?: string | null };
  errors?: string[];
  url_metadata?: { title?: string; site_name?: string; description?: string };
}
const STEPS = [
  { key: "content_extraction", title: "Read the source", note: "Extract readable content from your source.", icon: FileText },
  { key: "claim_extraction", title: "Identify factual claims", note: "Separate checkable statements from opinions.", icon: FileSearch },
  { key: "query_generation", title: "Prepare the research", note: "Build targeted searches for each claim.", icon: Search },
  { key: "live_search", title: "Search the web", note: "Look for relevant, independent sources.", icon: Globe2 },
  { key: "evidence_structuring", title: "Review the evidence", note: "Organize supporting and opposing findings.", icon: BookOpen },
  { key: "verification", title: "Assess each claim", note: "Compare claims with the collected evidence.", icon: ShieldCheck },
  { key: "report_generation", title: "Build your report", note: "Bring findings and export files together.", icon: FileText },
];
const VERDICTS = [
  { key: "True", label: "Supported", color: "#26764d", bg: "#eaf5ed", icon: CheckCircle2 },
  { key: "False", label: "Contradicted", color: "#b2544e", bg: "#fbefed", icon: XCircle },
  { key: "Partially True", label: "Partially true", color: "#a57829", bg: "#fbf4e5", icon: AlertCircle },
  { key: "Unverifiable", label: "Unverified", color: "#78827e", bg: "#eff2f0", icon: HelpCircle },
];
const verdictStyle = (key: string) => VERDICTS.find(v => v.key === key) || VERDICTS[3];
export function safeWebUrl(value?: string) { try { const url = new URL(value || ""); return ["http:", "https:"].includes(url.protocol) ? url.href : undefined; } catch { return undefined; } }
function domain(value: string) { try { return new URL(value).hostname.replace(/^www\./, ""); } catch { return "Source"; } }
function Badge({ verdict }: { verdict: string }) { const v = verdictStyle(verdict); return <span className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-semibold" style={{ background: v.bg, color: v.color }}><v.icon size={12}/>{v.label}</span>; }
interface Props { payload: VerifyPayload; onBack: () => void; onNewVerification: (p: VerifyPayload) => void; savedReport?: VerificationReport; onComplete?: (r: VerificationReport) => void; }

export default function VerifyResults({ payload, onBack, onNewVerification, savedReport, onComplete }: Props) {
  const [report, setReport] = useState<VerificationReport | null>(savedReport || null);
  const [loading, setLoading] = useState(!savedReport);
  const [error, setError] = useState("");
  const [status, setStatus] = useState<Record<string, string>>({});
  const [current, setCurrent] = useState("");
  const [claims, setClaims] = useState<{ claim_text: string }[]>(savedReport?.claims || []);
  const [meta, setMeta] = useState(savedReport?.url_metadata);
  const [tab, setTab] = useState("overview");
  const [filter, setFilter] = useState("all");
  const [expanded, setExpanded] = useState<number | null>(0);
  const [retry, setRetry] = useState(0);
  const completeRef = useRef(onComplete);
  completeRef.current = onComplete;
  const label = payload.query || payload.file?.name || "Uploaded source";

  useEffect(() => {
    if (savedReport) { setReport(savedReport); setLoading(false); return; }
    const controller = new AbortController();
    setReport(null); setLoading(true); setError(""); setStatus({}); setCurrent(""); setClaims([]); setMeta(undefined); setTab("overview");
    async function run() {
      // React's development effect check cleans up before this microtask.
      // Do not send a paid verification request from the discarded effect.
      await Promise.resolve();
      if (controller.signal.aborted) return;
      let metadata: VerificationReport["url_metadata"];
      try {
        let response: Response;
        if (payload.type === "text" || payload.type === "url") {
          const query = payload.query?.trim() || "";
          const body = payload.type === "url" || /^https?:\/\//i.test(query) ? { url: query } : { text: query };
          response = await fetch(API_URL + "/verify", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), signal: controller.signal });
        } else {
          const body = new FormData(); if (payload.file) body.append("file", payload.file); body.append("source_type", payload.type);
          response = await fetch(API_URL + "/verify-upload", { method: "POST", body, signal: controller.signal });
        }
        if (!response.ok) { let message = "Server error: " + response.status; try { const data = await response.json(); if (typeof data.detail === "string") message = data.detail; } catch {} throw new Error(message); }
        if (!response.headers.get("content-type")?.includes("text/event-stream")) { const data = await response.json(); throw new Error(data.error || data.detail || "The server did not return a verification stream."); }
        const reader = response.body?.getReader();
        if (!reader) throw new Error("The verification stream is unavailable.");
        const decoder = new TextDecoder();
        let buffer = "", eventName = "", terminal = false;
        const lineReceived = (raw: string) => {
          const line = raw.replace(/\r$/, "");
          if (line.startsWith("event:")) { eventName = line.slice(6).trim(); return; }
          if (!line.startsWith("data:")) return;
          let data;
          try { data = JSON.parse(line.slice(5).trim()); } catch { return; }
          if (eventName === "pipeline_step") {
            setCurrent(data.step); setStatus(previous => ({ ...previous, [data.step]: data.status }));
            if (data.detail?.url_metadata) { metadata = data.detail.url_metadata; setMeta(metadata); }
            if (data.step === "claim_extraction" && data.detail?.claims) setClaims(data.detail.claims);
          } else if (eventName === "error") {
            terminal = true; setError(data.message || "Verification could not finish."); setLoading(false);
            if (data.step) setStatus(previous => ({ ...previous, [data.step]: "failed" }));
          } else if (eventName === "complete") {
            terminal = true;
            if (data.errors?.length) setError(data.errors.join(" "));
            else if (!Array.isArray(data.verdicts) || !data.verdicts.length) setError("No checkable claims were returned. Try adding more context to your source.");
            else {
              const completed: VerificationReport = { ...data, url_metadata: metadata };
              setReport(completed); setTab("overview"); completeRef.current?.(completed);
            }
            setLoading(false);
          }
          eventName = "";
        };
        while (true) {
          const { done, value } = await reader.read();
          if (done) { buffer += decoder.decode(); if (buffer.trim()) lineReceived(buffer); break; }
          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split("\n"); buffer = lines.pop() || "";
          lines.forEach(lineReceived);
        }
        if (!terminal) throw new Error("The connection ended before your report was ready. Please try again.");
      } catch (e) { if (!controller.signal.aborted) { setError(e instanceof Error ? e.message : "Could not connect to the verification engine."); setLoading(false); } }
    }
    run(); return () => controller.abort();
  }, [payload, savedReport, retry]);

  const verdicts = report?.verdicts || [];
  const counts = VERDICTS.map(v => verdicts.filter(item => verdictStyle(item.verdict).key === v.key).length);
  const sourceMap = new Map<string, EvidenceSource>();
  verdicts.forEach(v => v.sources?.forEach(source => { const url = safeWebUrl(source.url); if (url) sourceMap.set(url, { ...source, url }); }));
  const sources = Array.from(sourceMap.values());
  const completedSteps = STEPS.filter(s => status[s.key] === "completed").length;
  const title = meta?.title || (payload.type === "url" ? domain(label) : payload.type === "text" ? "Claim verification" : payload.file?.name || "Source verification");
  const filtered = verdicts.map((v, i) => ({ v, i })).filter(({ v }) => filter === "all" || verdictStyle(v.verdict).key === filter);
  const exportUrl = (path?: string | null) => path && /^\/download\/(pdf|ppt)\/[a-zA-Z0-9_-]+$/.test(path) ? API_URL + path : undefined;

  const processing = <div className="grid items-start gap-6 lg:grid-cols-[1fr_1fr]">
    <section className="surface-card p-6"><div className="mb-6 flex items-center justify-between"><h2 className="section-heading">Verification progress</h2><span className="text-xs muted">{report ? 7 : completedSteps} of 7 steps</span></div>
      <ol>{STEPS.map((s, i) => { const done = !!report || status[s.key] === "completed"; const active = !done && current === s.key && loading; const failed = status[s.key] === "failed"; return <li key={s.key} className="relative flex gap-4 pb-6 last:pb-0">{i < 6 && <span className="absolute left-[15px] top-8 h-[calc(100%-30px)] w-px bg-[#e2ebe4]"/>}<span className={"relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border " + (done ? "border-[#d3e8da] bg-[#eaf4ed] text-[#28764e]" : failed ? "border-[#eed2cf] bg-[#fff0ee] text-[#b2544e]" : active ? "border-[#b4d2bf] bg-[#f1f8f3] text-[#176b4c]" : "border-[#e6ebe7] bg-white text-[#a0ada3]")}>{done ? <Check size={15}/> : active ? <Loader2 size={15} className="animate-spin"/> : failed ? <XCircle size={15}/> : <s.icon size={14}/>}</span><div className="pt-0.5"><h3 className={"text-xs font-semibold " + (!done && !active && !failed ? "text-[#8d9a90]" : "")}>{s.title}{active && <span className="ml-2 text-[10px] font-normal text-[#176b4c]">In progress</span>}</h3><p className="mt-1 text-[11px] leading-5 muted">{s.note}</p></div></li>; })}</ol>
    </section>
    <div className="space-y-5"><section className="surface-card p-6"><p className="eyebrow mb-3">Source under review</p><p className="break-words text-sm leading-6">{meta?.title || label}</p><span className="mt-4 inline-block rounded bg-[#f2f5f2] px-2 py-1 text-[10px] capitalize muted">{payload.type === "url" ? "Web article" : payload.type + " source"}</span></section><section className="surface-card p-6"><h2 className="section-heading mb-1">Claims identified</h2><p className="text-xs muted">{claims.length ? claims.length + " claims selected for evidence review" : "Checkable statements will appear as they’re found."}</p><div className="mt-5 space-y-4">{claims.map((claim, i) => <div key={i} className="flex gap-3 border-b border-[#edf1ed] pb-4 last:border-0 last:pb-0"><span className="pt-0.5 font-mono text-[10px] text-[#91a197]">{String(i + 1).padStart(2, "0")}</span><p className="text-xs leading-6 text-[#516458]">{claim.claim_text}</p></div>)}{!claims.length && <div className="flex items-center gap-2 rounded-lg bg-[#f7faf7] p-4 text-xs muted">{loading ? <><Loader2 size={14} className="animate-spin"/>Reading your source…</> : "No claims extracted yet."}</div>}</div></section></div>
  </div>;

  return <div className="workspace-enter">
    <button onClick={onBack} className="mb-6 flex items-center gap-1.5 text-xs muted hover:text-[#176b4c]"><ArrowLeft size={13}/>Back to workspace</button>
    <div className="mb-7 flex flex-wrap items-start justify-between gap-5"><div className="min-w-0 flex-1"><p className="eyebrow mb-2">{loading ? "Research in progress" : error ? "Verification interrupted" : "Verification report"}</p><h1 className="page-heading max-w-[850px] break-words">{loading ? "Following the evidence." : error ? "Let’s give that another look." : title}</h1><p className="mt-3 text-xs leading-6 muted">{loading ? "Praman is checking your claims against web sources. Keep this page open while we work." : error ? "Your source could not be fully verified. Review the details below." : verdicts.length + " claims reviewed · " + sources.length + " cited sources · AI-assisted analysis"}</p>{payload.type === "url" && safeWebUrl(payload.query) && <a href={safeWebUrl(payload.query)} target="_blank" rel="noopener noreferrer" className="mt-2 inline-flex items-center gap-1 text-[11px] font-medium text-[#176b4c]">View original source<ExternalLink size={11}/></a>}</div>
      {report && <div className="flex flex-wrap gap-2">{exportUrl(report.report_files?.pdf_url) && <a className="primary-button" href={exportUrl(report.report_files?.pdf_url)} target="_blank" rel="noopener noreferrer"><Download size={14}/>Export PDF</a>}{exportUrl(report.report_files?.ppt_url) && <a className="secondary-button" href={exportUrl(report.report_files?.ppt_url)} target="_blank" rel="noopener noreferrer">Slides<ExternalLink size={13}/></a>}</div>}
    </div>
    {error && <div role="alert" className="mb-6 rounded-xl border border-[#edd6ce] bg-[#fff6f2] p-5"><div className="flex gap-3"><AlertCircle size={20} className="shrink-0 text-[#b46243]"/><div><h2 className="text-sm font-semibold">We couldn’t complete this check</h2><p className="mt-2 break-words text-xs leading-6 text-[#896454]">{error}</p><div className="mt-4 flex flex-wrap gap-2"><button className="secondary-button" onClick={() => setRetry(n => n + 1)}><RotateCcw size={13}/>Try again</button><button className="secondary-button" onClick={onBack}>Edit source</button></div></div></div></div>}
    {!report ? <div aria-live="polite">{processing}</div> : <>
      <div className="mb-7 flex gap-6 overflow-x-auto border-b border-[#dfe7e1]" aria-label="Report sections">{[{ key: "overview", label: "Overview" }, { key: "claims", label: "Claims & evidence" }, { key: "sources", label: "Sources" }, { key: "processing", label: "Process" }].map(t => <button key={t.key} onClick={() => setTab(t.key)} aria-pressed={tab === t.key} className={"whitespace-nowrap border-b-2 pb-3.5 text-xs font-medium " + (tab === t.key ? "border-[#176b4c] text-[#176b4c]" : "border-transparent text-[#839087] hover:text-[#176b4c]")}>{t.label}{t.key === "claims" && <span className="ml-2 rounded bg-[#e8eee9] px-1.5 py-0.5 text-[9px]">{verdicts.length}</span>}</button>)}</div>
      {tab === "processing" ? processing : tab === "sources" ? <section className="surface-card p-6"><h2 className="section-heading">The source trail</h2><p className="mb-6 mt-2 text-xs muted">Open the original publications to inspect the context behind each finding.</p>{sources.length ? <div className="divide-y divide-[#e8eee9]">{sources.map((source, i) => <a key={source.url} href={source.url} target="_blank" rel="noopener noreferrer" className="flex items-start gap-4 py-5 first:pt-0"><span className="font-mono text-xs muted">{String(i + 1).padStart(2, "0")}</span><div className="min-w-0 flex-1"><p className="break-words text-sm font-medium text-[#176b4c]">{source.title || domain(source.url)}</p><p className="mt-1 text-[11px] muted">{domain(source.url)}</p>{source.relevance && <p className="mt-2 text-xs leading-6 muted">{source.relevance}</p>}</div><ExternalLink size={15} className="shrink-0 text-[#7a9885]"/></a>)}</div> : <p className="rounded-lg bg-[#f5f7f5] p-5 text-xs muted">No source links were returned for this report. Treat its findings as unresolved until you can inspect evidence.</p>}</section> : <>
        {tab === "overview" && <><div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">{VERDICTS.map((v, i) => <button key={v.key} onClick={() => { setFilter(v.key); setTab("claims"); }} className="surface-card p-5 text-left hover:border-[#bdd5c5]"><div className="mb-4 flex items-center justify-between"><span className="text-[11px] muted">{v.label}</span><v.icon size={16} style={{ color: v.color }}/></div><div className="flex items-end justify-between"><span className="text-3xl font-medium tracking-tight" style={{ color: v.color }}>{counts[i]}</span><ArrowRight size={14} className="mb-1 text-[#a2b1a7]"/></div></button>)}</div>
        <section className="surface-card mb-6 p-6"><div className="mb-4 flex items-center gap-2"><BookOpen size={17} className="text-[#176b4c]"/><h2 className="section-heading">What the evidence tells us</h2></div><p className="text-sm leading-7 text-[#5f7166]">{report.overall_assessment?.summary || "Review the individual claims below for the findings and available source evidence."}</p><div className="mt-5 flex h-1.5 overflow-hidden rounded-full bg-[#edf1ee]" aria-label="Distribution of verdicts">{VERDICTS.map((v, i) => <span key={v.key} style={{ width: (counts[i] / Math.max(1, verdicts.length) * 100) + "%", background: v.color }}/>)}</div><p className="mt-3 text-[10px] leading-5 muted">Findings reflect the sources retrieved for this check. Unverified means evidence was insufficient; it does not mean a claim is false.</p></section></>}
        <section className="surface-card overflow-hidden"><div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#e3e9e5] px-6 py-5"><div><h2 className="section-heading">A closer look at the claims</h2><p className="mt-1 text-[11px] muted">Expand a claim to review the reasoning and original sources.</p></div><select aria-label="Filter claims by verdict" value={filter} onChange={e => setFilter(e.target.value)} className="input-field text-xs"><option value="all">All verdicts ({verdicts.length})</option>{VERDICTS.map((v, i) => <option key={v.key} value={v.key}>{v.label} ({counts[i]})</option>)}</select></div>
        <div className="divide-y divide-[#e7ede8]">{filtered.length ? filtered.map(({ v, i }) => <article key={i}><button onClick={() => setExpanded(expanded === i ? null : i)} aria-expanded={expanded === i} aria-controls={"claim-detail-" + i} className="flex w-full items-start gap-3 p-5 text-left hover:bg-[#fafcfb] sm:gap-4 sm:px-6"><span className="mt-1 font-mono text-[10px] text-[#9aaa9e]">{String(i + 1).padStart(2, "0")}</span><div className="min-w-0 flex-1"><p className="mb-3 text-sm font-medium leading-6">{v.claim_text}</p><div className="flex flex-wrap items-center gap-3"><Badge verdict={v.verdict}/>{typeof v.confidence === "number" && <span className="text-[10px] muted">AI confidence: {Math.round(Math.min(1, Math.max(0, v.confidence)) * 100)}%</span>}<span className="text-[10px] muted">{v.sources?.filter(s => safeWebUrl(s.url)).length || 0} cited sources</span></div></div><ChevronDown size={16} className={"mt-1 shrink-0 text-[#7d9586] transition-transform " + (expanded === i ? "rotate-180" : "")}/></button>
        {expanded === i && <div id={"claim-detail-" + i} className="border-t border-[#edf1ed] bg-[#fafcfb] p-6 sm:pl-14"><p className="eyebrow mb-2">Reasoning</p><p className="text-xs leading-7 text-[#62756a]">{v.explanation || "No detailed explanation was returned."}</p>{v.key_evidence && <div className="mt-5 border-l-2 border-[#aacdb5] pl-4"><p className="eyebrow mb-2">Key evidence</p><p className="text-xs leading-7 text-[#526e5c]">{v.key_evidence}</p></div>}<div className="mt-5"><p className="eyebrow mb-3">Source references</p>{v.sources?.some(s => safeWebUrl(s.url)) ? <div className="grid gap-2 xl:grid-cols-2">{v.sources.filter(s => safeWebUrl(s.url)).map((s, j) => <a key={j} href={safeWebUrl(s.url)} target="_blank" rel="noopener noreferrer" className="flex items-start gap-3 rounded-lg border border-[#e0e8e2] bg-white p-3 hover:border-[#adc8b6]"><Globe2 size={15} className="mt-0.5 shrink-0 text-[#739781]"/><div className="min-w-0 flex-1"><p className="break-words text-xs font-medium text-[#3c6750]">{s.title || domain(s.url)}</p><p className="mt-1 text-[10px] muted">{domain(s.url)}</p></div><ExternalLink size={12} className="mt-0.5 shrink-0 muted"/></a>)}</div> : <p className="text-xs muted">No source links were provided for this claim.</p>}</div><p className="mt-5 text-[10px] muted">AI confidence is a model estimate, not a measured probability of truth.</p></div>}</article>) : <p className="p-8 text-center text-sm muted">No claims with this verdict.</p>}</div></section>
      </>}
      <ChatWidget reportContext={JSON.stringify({ summary: report.overall_assessment?.summary, verdicts })} onNewSource={onNewVerification}/>
    </>}
  </div>;
}
