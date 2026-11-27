"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowUpRight, BookOpen, Check, ChevronRight, FileCheck2, FileText, FolderOpen, Menu, Plus, ScanLine, ShieldCheck, X } from "lucide-react";

export type WorkspaceView = "new" | "reports" | "method" | "result";
interface Props {
  children: React.ReactNode; view: WorkspaceView; onNavigate: (view: WorkspaceView) => void;
  recent: { id: string; label: string }[]; onOpen: (id: string) => void; hasSession: boolean;
}
export default function DashboardLayout({ children, view, onNavigate, recent, onOpen, hasSession }: Props) {
  const [menu, setMenu] = useState(false);
  const [mobile, setMobile] = useState(false);
  const navigationRef = useRef<HTMLElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const [status, setStatus] = useState<"checking" | "online" | "offline">("checking");
  useEffect(() => {
    const query = window.matchMedia("(max-width: 767px)");
    const update = () => { setMobile(query.matches); if (!query.matches) setMenu(false); };
    update(); query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  useEffect(() => {
    if (!menu || !mobile) return;
    const previousOverflow = document.body.style.overflow;
    const content = contentRef.current;
    document.body.style.overflow = "hidden";
    content?.setAttribute("inert", "");
    closeButtonRef.current?.focus();
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") { event.preventDefault(); setMenu(false); return; }
      if (event.key !== "Tab") return;
      const controls = Array.from(navigationRef.current?.querySelectorAll<HTMLElement>('button:not([disabled]), a[href], [tabindex="0"]') || []).filter(control => control.offsetParent !== null);
      const first = controls[0], last = controls[controls.length - 1];
      if (event.shiftKey && (document.activeElement === first || !navigationRef.current?.contains(document.activeElement))) { event.preventDefault(); last?.focus(); }
      else if (!event.shiftKey && (document.activeElement === last || !navigationRef.current?.contains(document.activeElement))) { event.preventDefault(); first?.focus(); }
    };
    document.addEventListener("keydown", handleKey);
    return () => {
      document.body.style.overflow = previousOverflow;
      content?.removeAttribute("inert");
      document.removeEventListener("keydown", handleKey);
      if (window.matchMedia("(max-width: 767px)").matches) menuButtonRef.current?.focus();
    };
  }, [menu, mobile]);
  useEffect(() => {
    const controller = new AbortController();
    const check = () => fetch((process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000") + "/health", { signal: controller.signal })
      .then(r => { if (!r.ok) throw new Error(); return r.json(); })
      .then(data => setStatus(data.pipeline_ready && data.groq_configured ? "online" : "offline"))
      .catch(e => { if (e.name !== "AbortError") setStatus("offline"); });
    check(); const interval = setInterval(check, 60000);
    return () => { controller.abort(); clearInterval(interval); };
  }, []);
  const navigate = (target: WorkspaceView) => { onNavigate(target); setMenu(false); };
  const title = { new: "New verification", reports: "My reports", method: "Our methodology", result: "Verification report" }[view];
  return <div>
    <a href="#main-content" className="sr-only z-[80] rounded bg-white p-4 focus:not-sr-only focus:fixed focus:left-4 focus:top-4">Skip to content</a>
    {menu && <button aria-label="Close navigation" className="fixed inset-0 z-40 bg-[#10291d55] md:hidden" onClick={() => setMenu(false)}/>}
    <aside id="workspace-navigation" ref={navigationRef} role={menu && mobile ? "dialog" : undefined} aria-modal={menu && mobile ? true : undefined} aria-label="Workspace navigation" className={"fixed inset-y-0 left-0 z-50 flex w-[226px] flex-col border-r border-[#e0e7e1] bg-[#fcfdfc] px-4 transition-transform min-[768px]:max-[1100px]:w-[210px] " + (menu ? "visible translate-x-0" : "invisible -translate-x-full md:visible md:translate-x-0")}>
      <div className="flex h-[85px] items-center justify-between px-3"><button onClick={() => navigate("new")} className="flex items-center gap-2.5 text-left" aria-label="Praman home"><span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#176b4c] text-white"><ShieldCheck size={23} strokeWidth={1.7}/></span><span className="text-[24px] font-semibold tracking-[-.06em]">praman<span className="ml-1 text-[#176b4c]">.</span></span></button><button ref={closeButtonRef} className="icon-button md:hidden" aria-label="Close menu" onClick={() => setMenu(false)}><X size={18}/></button></div>
      <button onClick={() => navigate("new")} className="primary-button mt-2 w-full"><Plus size={16}/>New verification</button>
      <p className="eyebrow mb-3 ml-3 mt-8">Workspace</p>
      <nav className="space-y-1" aria-label="Main navigation">
        {[{ id: "new" as const, label: "Verify content", icon: ScanLine }, { id: "reports" as const, label: "My reports", icon: FolderOpen }, { id: "method" as const, label: "Methodology", icon: BookOpen }].map(item => <button key={item.id} onClick={() => navigate(item.id)} aria-current={view === item.id ? "page" : undefined} className={"flex w-full items-center gap-3 rounded-lg px-3 py-3 text-[13px] font-medium " + (view === item.id ? "bg-[#eaf3ed] text-[#176b4c]" : "text-[#718078] hover:bg-[#f0f4f1] hover:text-[#263e2e]")}><item.icon size={17} strokeWidth={1.7}/>{item.label}{item.id === "reports" && recent.length > 0 && <span className="ml-auto rounded bg-[#e8eee9] px-1.5 text-[10px]">{recent.length}</span>}</button>)}
        {hasSession && <button className={"flex w-full items-center gap-3 rounded-lg px-3 py-3 text-[13px] " + (view === "result" ? "bg-[#eaf3ed] text-[#176b4c]" : "text-[#718078]")} onClick={() => navigate("result")}><FileCheck2 size={17}/>Current verification</button>}
      </nav>
      <div className="mt-9 flex-1 overflow-y-auto"><p className="eyebrow mb-3 ml-3">Recently checked</p>{recent.length ? recent.slice(0, 4).map(item => <button key={item.id} onClick={() => { onOpen(item.id); setMenu(false); }} className="flex w-full items-start gap-2.5 rounded-lg px-3 py-2.5 text-left text-[11px] leading-5 text-[#748078] hover:bg-[#f0f4f1]"><FileText size={14} className="mt-0.5 shrink-0"/><span className="line-clamp-2 break-words">{item.label}</span></button>) : <p className="px-3 text-[11px] leading-5 text-[#94a098]">Your completed checks<br/>will appear here.</p>}</div>
      <div className="mb-5 rounded-xl border border-[#dfe9e1] bg-[#f1f6f2] p-4"><span className="mb-2 inline-flex rounded-lg bg-white p-1.5 text-[#658671]"><BookOpen size={16}/></span><p className="text-xs font-medium">Evidence before conclusions.</p><p className="mt-1.5 text-[11px] leading-5 muted">See how we turn a claim into a checkable report.</p><button onClick={() => navigate("method")} className="mt-3 flex items-center gap-1 text-[11px] font-semibold text-[#176b4c]">How Praman works<ArrowUpRight size={12}/></button></div>
      <div className="flex items-center gap-2.5 border-t border-[#e3e9e5] px-2 py-5"><span className="flex h-8 w-8 items-center justify-center rounded-full border border-[#d7e2d9] bg-[#edf2ee] text-[11px] font-semibold text-[#65776a]">P</span><div><p className="text-xs font-medium">Personal workspace</p><p className="mt-0.5 text-[10px] muted">Reports saved on this browser</p></div></div>
    </aside>
    <div ref={contentRef} className="workspace-body">
      <header className="flex h-[72px] items-center justify-between gap-3 border-b border-[#e3e9e5] bg-white px-5 md:px-9">
        <div className="flex items-center gap-2 text-xs"><button ref={menuButtonRef} className="icon-button md:hidden" aria-label="Open navigation" aria-expanded={menu} aria-controls="workspace-navigation" onClick={() => setMenu(true)}><Menu size={20}/></button><span className="hidden text-[#8a978d] sm:inline">Workspace</span><ChevronRight size={13} className="hidden text-[#a8b2ab] sm:block"/><span className="font-medium">{title}</span></div>
        <div className="flex items-center gap-2 rounded-full border border-[#e5ebe6] px-3 py-1.5 text-[10px] text-[#69806e]" role="status"><span className={"h-1.5 w-1.5 rounded-full " + (status === "online" ? "bg-[#439764]" : status === "offline" ? "bg-[#cb8c45]" : "bg-[#a4b0a7]")}/>{status === "online" ? "Verification engine online" : status === "offline" ? "Engine unavailable" : "Connecting to engine"}</div>
      </header>
      <main id="main-content" className="workspace-content">{children}</main>
      <footer className="mx-5 flex flex-wrap items-center justify-between gap-2 border-t border-[#e2e8e3] py-5 text-[10px] text-[#91a095] md:mx-10"><span className="flex items-center gap-1.5"><Check size={12}/>AI-assisted research. Human judgment.</span><span>Praman · A little more certainty.</span></footer>
    </div>
  </div>;
}
