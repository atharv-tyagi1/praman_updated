"use client";

import { useRef, useState } from "react";
import { AlignLeft, ArrowRight, Check, FileText, Image as ImageIcon, Link2, Mic, Sparkles, UploadCloud, X } from "lucide-react";

export interface VerifyPayload { type: string; query?: string; file?: File; }
const TYPES = [
  { key: "text", label: "Text", icon: AlignLeft, accept: "", hint: "" },
  { key: "url", label: "Link", icon: Link2, accept: "", hint: "" },
  { key: "document", label: "Document", icon: FileText, accept: ".pdf,.docx,.txt", hint: "PDF, DOCX or TXT" },
  { key: "image", label: "Image", icon: ImageIcon, accept: ".jpg,.jpeg,.png,.webp", hint: "JPG, PNG or WebP" },
  { key: "audio", label: "Audio", icon: Mic, accept: ".mp3,.wav,.m4a,.ogg,.flac", hint: "MP3, WAV, M4A, OGG or FLAC" },
];

export default function Hero({ onVerify, initialPayload }: { onVerify?: (p: VerifyPayload) => void; initialPayload?: VerifyPayload }) {
  const [type, setType] = useState(initialPayload?.type || "text");
  const [query, setQuery] = useState(initialPayload?.query || "");
  const [file, setFile] = useState<File | null>(initialPayload?.file || null);
  const [error, setError] = useState("");
  const [drag, setDrag] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const textarea = useRef<HTMLTextAreaElement>(null);
  const config = TYPES.find(t => t.key === type)!;
  const isUpload = !["text", "url"].includes(type);
  function chooseFile(candidate?: File) {
    if (!candidate) return;
    const extension = "." + candidate.name.split(".").pop()?.toLowerCase();
    if (!config.accept.split(",").includes(extension)) { setError("Choose a " + config.hint + " file."); return; }
    if (candidate.size === 0 || candidate.size > 20 * 1024 * 1024) { setError("Choose a non-empty file smaller than 20 MB."); return; }
    setFile(candidate); setError("");
  }
  function submit() {
    setError("");
    if (isUpload) { if (file) onVerify?.({ type, file }); return; }
    if (!query.trim()) return;
    const isUrl = type === "url" || /^https?:\/\//i.test(query.trim());
    if (isUrl) {
      try { const u = new URL(query.trim()); if (!["http:", "https:"].includes(u.protocol)) throw new Error(); }
      catch { setError("Enter a complete article URL, starting with https://."); return; }
    }
    onVerify?.({ type: isUrl ? "url" : "text", query: query.trim() });
  }
  return <section className="surface-card overflow-hidden shadow-[0_3px_15px_#213c2a03]" aria-label="New verification">
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#e3e9e5] px-6 py-5">
      <div className="flex items-center gap-2.5"><span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#edf5ef] text-[#176b4c]"><Sparkles size={15}/></span><h2 className="section-heading">What would you like to verify?</h2></div>
      <span className="eyebrow">New verification</span>
    </div>
    <div className="p-6">
      <div className="mb-6 flex flex-wrap gap-1.5" aria-label="Source type">
        {TYPES.map(t => <button key={t.key} type="button" aria-pressed={type === t.key} onClick={() => { setType(t.key); setFile(null); setError(""); }} className={"flex items-center gap-2 rounded-lg border px-3.5 py-2 text-xs font-medium " + (type === t.key ? "border-[#bcd9c8] bg-[#edf5ef] text-[#176b4c]" : "border-transparent text-[#79847e] hover:bg-[#f5f7f6]")}><t.icon size={15}/>{t.label}</button>)}
      </div>
      {isUpload ? <div onDragOver={e => { e.preventDefault(); setDrag(true); }} onDragLeave={() => setDrag(false)} onDrop={e => { e.preventDefault(); setDrag(false); chooseFile(e.dataTransfer.files[0]); }} className={"flex min-h-[190px] flex-col items-center justify-center rounded-xl border border-dashed px-5 text-center " + (drag ? "border-[#176b4c] bg-[#edf5ef]" : "border-[#d7e1da] bg-[#fafcfb]")}>
        <input ref={input} type="file" className="sr-only" tabIndex={-1} accept={config.accept} aria-label={"Upload " + type} onChange={e => { chooseFile(e.target.files?.[0]); e.target.value = ""; }}/>
        {file ? <><span className="mb-3 rounded-full bg-[#e4f0e8] p-3 text-[#176b4c]"><Check size={22}/></span><p className="max-w-full break-all font-medium">{file.name}</p><p className="mt-1 text-xs muted">{(file.size / 1024 / 1024).toFixed(2)} MB · Ready to verify</p><button className="mt-3 flex items-center gap-1 text-xs text-[#718078]" onClick={() => setFile(null)}><X size={13}/>Remove file</button></> : <><UploadCloud size={27} className="mb-3 text-[#6a8f79]"/><button className="font-medium text-[#176b4c] underline underline-offset-4" onClick={() => input.current?.click()}>Choose a file</button><p className="mt-1 text-xs muted">or drag and drop it here</p><p className="mt-4 text-[11px] muted">{config.hint} · Up to 20 MB</p></>}
      </div> : <div>
        <label className="mb-2.5 block text-xs font-medium text-[#4b6053]" htmlFor="verification-input">{type === "url" ? "Article or webpage URL" : "Your claim or content"}</label>
        {type === "url" ? <div className="flex min-h-[172px] flex-col justify-center rounded-xl border border-[#dfe6e1] bg-[#fafcfb] p-5"><div className="relative"><Link2 size={16} className="absolute left-3 top-3.5 text-[#87958b]"/><input id="verification-input" type="url" className="input-field w-full" style={{ paddingLeft: 40 }} value={query} onChange={e => setQuery(e.target.value)} placeholder="https://example.com/article" onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); submit(); } }}/></div><p className="mt-3 text-xs muted">We’ll read the page and identify the claims that can be checked.</p></div> : <textarea ref={textarea} id="verification-input" className="input-field min-h-[172px] w-full border-[#dfe6e1] bg-[#fafcfb] p-4 text-sm leading-7" placeholder="Paste a claim, a news story, or something you’ve seen online…" value={query} maxLength={10000} onChange={e => setQuery(e.target.value)} onKeyDown={e => { if ((e.ctrlKey || e.metaKey) && e.key === "Enter") { e.preventDefault(); submit(); } }}/>}
        <div className="mt-2 flex justify-between text-[10px] text-[#8c988f]"><span>{type === "text" ? "Be specific. Names, dates, and context help us find relevant evidence." : "Use a publicly accessible page."}</span>{type === "text" && <span className="ml-3 shrink-0">{query.length.toLocaleString()} / 10,000</span>}</div>
      </div>}
      {error && <p role="alert" className="mt-3 text-xs text-[#ad443d]">{error}</p>}
      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[#eef1ee] pt-5"><span className="flex items-center gap-1.5 text-[11px] muted"><Check size={13} className="text-[#176b4c]"/>Live web research included</span><button type="button" className="primary-button" disabled={isUpload ? !file : !query.trim()} onClick={submit}>Verify content<ArrowRight size={15}/></button></div>
    </div>
    {!isUpload && <div className="flex flex-wrap items-center gap-2 border-t border-[#e9eee9] bg-[#fafcfb] px-6 py-3.5"><span className="mr-1 text-[11px] muted">Try an example</span>{["Earth orbits the Sun.", "The Great Wall is visible from the Moon."].map((example, i) => <button key={example} onClick={() => { setType("text"); setQuery(example); setError(""); textarea.current?.focus(); }} className="rounded-md border border-[#e2e9e3] bg-white px-2.5 py-1.5 text-[10px] text-[#5d7164] hover:border-[#9ebca8]">{i === 0 ? "A science claim" : "A popular myth"}<ArrowRight size={10} className="ml-2 inline"/></button>)}</div>}
  </section>;
}
