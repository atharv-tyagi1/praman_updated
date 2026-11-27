"use client";

import { useCallback, useEffect, useState } from "react";
import { ArrowRight, ArrowUpRight, BookOpen, Check, CheckCircle2, ChevronRight, FileCheck2, FileText, Globe2, Layers3, Link2, ListChecks, LockKeyhole, Search, ShieldCheck, Sparkles } from "lucide-react";
import Hero, { VerifyPayload } from "@/components/Hero";
import DashboardLayout, { WorkspaceView } from "@/components/DashboardLayout";
import VerifyResults, { VerificationReport } from "@/components/VerifyResults";

interface SavedItem { id: string; label: string; type: string; createdAt: string; report: VerificationReport; query?: string; }
interface Session { id: string; payload: VerifyPayload; savedReport?: VerificationReport; }
const STORAGE_KEY = "praman.reports.v1";

export default function Home() {
  const [view, setView] = useState<WorkspaceView>("new");
  const [session, setSession] = useState<Session | null>(null);
  const [reports, setReports] = useState<SavedItem[]>([]);
  const [draft, setDraft] = useState<VerifyPayload | undefined>();
  const [search, setSearch] = useState("");
  const [storageError, setStorageError] = useState("");
  const [hydrated, setHydrated] = useState(false);
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
      if (Array.isArray(saved)) setReports(saved.filter(item => typeof item?.id === "string" && typeof item?.label === "string" && typeof item?.createdAt === "string" && Array.isArray(item?.report?.verdicts)).slice(0, 20));
    } catch { setStorageError("Saved reports could not be read in this browser. New checks will still work."); }
    setHydrated(true);
  }, []);
  useEffect(() => {
    if (!hydrated) return;
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(reports)); }
    catch { setStorageError("Browser storage is full or unavailable. Keep this report open or export it before leaving."); }
  }, [reports, hydrated]);
  function navigate(next: WorkspaceView) {
    setView(next);
    if (next === "new") setDraft(undefined);
    window.scrollTo({ top: 0, behavior: "auto" });
  }
  function verify(payload: VerifyPayload) {
    setSession({ id: crypto.randomUUID(), payload }); setView("result"); setDraft(undefined);
    window.scrollTo({ top: 0, behavior: "auto" });
  }
  function open(id: string) {
    const item = reports.find(r => r.id === id); if (!item) return;
    setSession({ id: item.id, payload: { type: item.type, query: item.query || item.label }, savedReport: item.report });
    setView("result"); window.scrollTo({ top: 0, behavior: "auto" });
  }
  const save = useCallback((report: VerificationReport) => {
    if (!session) return;
    const item: SavedItem = { id: session.id, label: report.url_metadata?.title || session.payload.query || session.payload.file?.name || "Uploaded source", type: session.payload.type, query: session.payload.query, createdAt: new Date().toISOString(), report };
    setReports(previous => [item, ...previous.filter(r => r.id !== item.id)].slice(0, 20));
  }, [session]);
  const matchingReports = reports.filter(item => item.label.toLowerCase().includes(search.toLowerCase()));
  const date = (timestamp: string) => new Date(timestamp).toLocaleDateString(undefined, { day: "numeric", month: "short" });
  function reportList(items: SavedItem[]) {
    return <div className="divide-y divide-[#e8eee9]">{items.map(item => <button key={item.id} className="flex w-full items-center gap-3 px-5 py-4 text-left hover:bg-[#fafcfb] sm:gap-4 sm:px-6" onClick={() => open(item.id)}>
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#e4ebe5] bg-[#f6f9f6] text-[#7a9483]">{item.type === "url" ? <Link2 size={16}/> : <FileText size={16}/>}</span>
      <div className="min-w-0 flex-1"><p className="truncate text-xs font-medium">{item.label}</p><p className="mt-1.5 text-[10px] muted"><span className="capitalize">{item.type === "url" ? "Web article" : item.type}</span> · {item.report.verdicts.length} claims reviewed</p></div>
      <span className="hidden items-center gap-1.5 rounded-full bg-[#edf5ef] px-2.5 py-1 text-[10px] text-[#40805b] sm:flex"><Check size={11}/>Complete</span><span className="ml-2 hidden text-[10px] muted sm:inline">{date(item.createdAt)}</span><ChevronRight size={14} className="ml-1 shrink-0 text-[#91a396]"/>
    </button>)}</div>;
  }
  return <DashboardLayout view={view} onNavigate={navigate} recent={reports} onOpen={open} hasSession={!!session}>
    {storageError && <p role="status" className="mb-5 rounded-lg border border-[#eadab7] bg-[#fff9eb] p-3 text-xs text-[#8f722e]">{storageError}</p>}
    {view === "new" && <div className="workspace-enter">
      <div className="mb-8"><div className="eyebrow mb-3 flex items-center gap-2 text-[#648371]"><span className="h-1.5 w-1.5 rounded-full bg-[#62977a]"/>A little more certainty</div><h1 className="page-heading">Get the facts. See the evidence.</h1><p className="mt-3 text-[13px] leading-6 muted">Turn a claim, an article, or a file into a report you can examine.</p></div>
      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_285px]">
        <div className="min-w-0"><Hero onVerify={verify} initialPayload={draft}/>
          <div className="mt-5 grid grid-cols-3 gap-3 px-1">{[{ icon: Globe2, title: "Live source research", sub: "Beyond a single perspective" }, { icon: ListChecks, title: "Claim-level findings", sub: "Reasoning you can inspect" }, { icon: FileCheck2, title: "Reports to take with you", sub: "Export to PDF or slides" }].map(item => <div key={item.title} className="flex gap-2.5"><item.icon size={16} className="mt-0.5 hidden shrink-0 text-[#8aa694] sm:block"/><div><p className="text-[10px] font-medium text-[#62796a]">{item.title}</p><p className="mt-1 text-[9px] text-[#9aa79e]">{item.sub}</p></div></div>)}</div>
        </div>
        <aside className="grid gap-5 md:grid-cols-2 xl:grid-cols-1">
          <section className="relative overflow-hidden rounded-[14px] bg-[#193c2d] px-6 py-6 text-white">
            <div className="absolute -right-9 -top-12 h-40 w-40 rounded-full border border-[#64846b30]"/><div className="absolute -right-4 -top-7 h-28 w-28 rounded-full border border-[#64846b30]"/>
            <div className="relative"><span className="mb-5 inline-flex rounded-lg border border-[#87b19440] bg-[#85af8e12] p-2"><ShieldCheck size={21} strokeWidth={1.4} className="text-[#b8d2bf]"/></span><p className="text-[10px] font-medium uppercase tracking-[.14em] text-[#98b3a1]">Built for a closer look</p><h2 className="mt-3 text-[23px] font-medium leading-[1.35] tracking-[-.04em]">From a claim.<br/>To a clearer picture.</h2><p className="mt-3 text-xs leading-6 text-[#a7bfae]">Follow the sources, understand the context, and see where the evidence stands.</p><div className="my-5 h-px bg-[#a6c5af20]"/><div className="space-y-3">{["Submit your source", "Follow the evidence", "Make an informed judgment"].map((item, i) => <div className="flex items-center gap-2.5 text-[11px] text-[#d2dfd5]" key={item}><span className="flex h-5 w-5 items-center justify-center rounded-full border border-[#71967d55] text-[9px] text-[#a5c4ad]">{i + 1}</span>{item}</div>)}</div><button onClick={() => navigate("method")} className="mt-5 flex items-center gap-2 text-[11px] font-medium text-[#c3dccb] hover:text-white">Explore our process<ArrowUpRight size={13}/></button></div>
          </section>
          <section className="rounded-xl border border-[#e2e8e2] px-5 py-4"><div className="flex items-center gap-2 text-xs font-medium text-[#5f7968]"><Sparkles size={14}/>Better context, better research</div><p className="mt-2 text-[11px] leading-6 muted">Include the original wording and source where possible. Specific claims are easier to investigate than broad opinions.</p></section>
        </aside>
      </div>
      <section className="surface-card mt-8 overflow-hidden"><div className="flex items-center justify-between gap-4 px-6 py-5"><div><h2 className="section-heading">Your recent verifications</h2><p className="mt-1 text-[11px] muted">Pick up where your research left off.</p></div><button className="flex shrink-0 items-center gap-1.5 text-[11px] font-medium text-[#176b4c]" onClick={() => navigate("reports")}>View all<ArrowRight size={13}/></button></div>
        {reports.length ? reportList(reports.slice(0, 3)) : <div className="flex flex-wrap items-center gap-4 border-t border-[#e8eee9] px-6 py-6"><span className="rounded-xl bg-[#f1f6f2] p-3 text-[#88a28f]"><FileCheck2 size={23} strokeWidth={1.4}/></span><div><p className="text-xs font-medium text-[#657b6b]">Your first report starts with a question.</p><p className="mt-1 text-[11px] muted">Run a verification above. Your completed reports will be saved here.</p></div></div>}
      </section>
    </div>}
    {view === "reports" && <div className="workspace-enter"><p className="eyebrow mb-3">Your research library</p><h1 className="page-heading">My reports</h1><p className="mb-7 mt-3 text-[13px] muted">Revisit your findings, inspect the sources, and export a report.</p><div className="surface-card overflow-hidden"><div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#e5ebe6] p-5"><span className="text-xs font-medium">{reports.length} saved reports</span><div className="relative"><Search size={15} className="absolute left-3 top-3.5 text-[#90a094]"/><input className="input-field w-full text-xs sm:w-64" style={{ paddingLeft: 36 }} aria-label="Search saved reports" placeholder="Search your reports…" value={search} onChange={e => setSearch(e.target.value)}/></div></div>{matchingReports.length ? reportList(matchingReports) : <div className="px-5 py-16 text-center"><FileSearchEmpty/><h2 className="mt-4 section-heading">{reports.length ? "No matching reports" : "Your research, all in one place."}</h2><p className="mb-5 mt-2 text-xs muted">{reports.length ? "Try a different title or keyword." : "Complete your first verification to start building your library."}</p>{!reports.length && <button className="primary-button" onClick={() => navigate("new")}>Start a verification<ArrowRight size={14}/></button>}</div>}</div><p className="mt-5 flex items-center gap-2 text-[11px] muted"><LockKeyhole size={12}/>The latest 20 reports are saved in this browser. Export reports you want to keep.</p></div>}
    {view === "method" && <div className="workspace-enter"><p className="eyebrow mb-3">Behind every finding</p><h1 className="page-heading">A clear path from claim to evidence.</h1><p className="mb-8 mt-3 max-w-2xl text-sm leading-7 muted">Praman assists your research by identifying factual claims, searching the web, and explaining what the available sources support.</p><div className="grid gap-5 lg:grid-cols-3">{[{ icon: FileText, number: "01", title: "Start with the source", text: "Submit text, an article link, a document, an image, or audio. Praman reads the content and selects factual statements that can be checked." }, { icon: Globe2, number: "02", title: "Build an evidence trail", text: "Targeted web searches look for material relevant to each claim. The AI organizes the findings and compares supporting and opposing evidence." }, { icon: FileCheck2, number: "03", title: "Review the findings", text: "Each claim receives an assessment, an explanation, and available source links. Review these together, then export your findings as a PDF or slide deck." }].map(item => <section className="surface-card p-6" key={item.number}><div className="mb-7 flex items-center justify-between"><span className="rounded-lg bg-[#edf5ef] p-2.5 text-[#528064]"><item.icon size={22}/></span><span className="font-mono text-xs text-[#9daf9f]">{item.number}</span></div><h2 className="section-heading">{item.title}</h2><p className="mt-3 text-xs leading-7 muted">{item.text}</p></section>)}</div>
      <section className="surface-card mt-6 p-6 sm:p-8"><h2 className="section-heading mb-6">Understand the verdicts</h2><div className="grid gap-6 sm:grid-cols-2">{[{ label: "Supported", color: "#26764d", text: "The retrieved evidence supports the claim as stated." }, { label: "Contradicted", color: "#b2544e", text: "The retrieved evidence contradicts the claim." }, { label: "Partially true", color: "#a57829", text: "Some elements are supported, but context, details, or conflicting evidence affect the assessment." }, { label: "Unverified", color: "#78827e", text: "There is not enough evidence to reach a reliable conclusion." }].map(v => <div key={v.label}><p className="flex items-center gap-2 text-xs font-semibold" style={{ color: v.color }}><span className="h-2 w-2 rounded-full" style={{ background: v.color }}/>{v.label}</p><p className="mt-2 text-xs leading-6 muted">{v.text}</p></div>)}</div></section><div className="mt-6 flex items-start gap-3 rounded-xl border border-[#dde7df] bg-[#edf4ef] p-5"><BookOpen size={19} className="mt-0.5 shrink-0 text-[#688873]"/><div><h3 className="text-xs font-semibold">A research assistant, with you in the editor’s chair.</h3><p className="mt-2 text-xs leading-6 text-[#718476]">AI can misread context or miss relevant sources. Confidence scores are model estimates. Check original sources and dates before relying on or sharing a conclusion. Uploaded files are processed for verification; saved reports remain in this browser, while export files are generated on the local server.</p></div></div><button className="primary-button mt-7" onClick={() => navigate("new")}>Put a claim to the test<ArrowRight size={14}/></button>
    </div>}
    {session && <div className={view === "result" ? "" : "hidden"}><VerifyResults key={session.id} payload={session.payload} savedReport={session.savedReport} onComplete={save} onNewVerification={verify} onBack={() => { setDraft(session.payload); setView("new"); window.scrollTo({ top: 0, behavior: "auto" }); }}/></div>}
  </DashboardLayout>;
}
function FileSearchEmpty() { return <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#edf4ee] text-[#83a28c]"><Layers3 size={27} strokeWidth={1.3}/></div>; }
