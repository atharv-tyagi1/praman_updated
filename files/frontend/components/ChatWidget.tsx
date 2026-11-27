"use client";

import { useEffect, useId, useRef, useState } from "react";
import { ArrowUp, ArrowUpRight, CircleAlert, Loader2, MessageCircle, RotateCcw, Sparkles, X } from "lucide-react";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
const STARTER_QUESTIONS = [
  "Summarize the key findings",
  "Which claims need more evidence?",
  "What should I check before sharing?",
];

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
}

interface ChatWidgetProps {
  reportContext: string;
  onNewSource: (payload: { type: string; query?: string; file?: File }) => void;
}

export default function ChatWidget({ reportContext }: ChatWidgetProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const panelId = useId();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const conversationRef = useRef<HTMLDivElement>(null);
  const requestRef = useRef<AbortController | null>(null);
  const lastQuestionRef = useRef("");
  const messageSequence = useRef(0);

  // Each report gets its own conversation; cancel work tied to the previous one.
  useEffect(() => {
    requestRef.current?.abort();
    requestRef.current = null;
    setMessages([]);
    setInput("");
    setError(null);
    setIsLoading(false);
    lastQuestionRef.current = "";
    return () => {
      requestRef.current?.abort();
      requestRef.current = null;
    };
  }, [reportContext]);

  useEffect(() => {
    if (!isOpen) return;
    inputRef.current?.focus();
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        setIsOpen(false);
        triggerRef.current?.focus();
      }
    };
    document.addEventListener("keydown", handleEscape);
    return () => document.removeEventListener("keydown", handleEscape);
  }, [isOpen]);

  useEffect(() => {
    const conversation = conversationRef.current;
    if (conversation) conversation.scrollTop = conversation.scrollHeight;
  }, [messages, isLoading, error, isOpen]);

  const closePanel = () => {
    setIsOpen(false);
    triggerRef.current?.focus();
  };

  const sendQuestion = async (question: string, retry = false) => {
    const trimmedQuestion = question.trim();
    if (!trimmedQuestion || requestRef.current) return;

    const controller = new AbortController();
    requestRef.current = controller;
    lastQuestionRef.current = trimmedQuestion;
    setError(null);
    setIsLoading(true);
    setInput("");
    if (!retry) {
      setMessages((previous) => [...previous, {
        id: `question-${++messageSequence.current}`,
        role: "user",
        content: trimmedQuestion,
      }]);
    }

    try {
      const response = await fetch(`${API_URL}/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: trimmedQuestion, report_context: reportContext }),
        signal: controller.signal,
      });
      const data = await response.json().catch(() => null);
      if (!response.ok || !data?.success || typeof data.reply !== "string" || !data.reply.trim()) {
        throw new Error("The assistant couldn’t answer right now. Please try again.");
      }
      if (controller.signal.aborted) return;
      setMessages((previous) => [...previous, {
        id: `answer-${++messageSequence.current}`,
        role: "assistant",
        content: data.reply.trim(),
      }]);
    } catch (failure) {
      if (!controller.signal.aborted) {
        setError(failure instanceof TypeError
          ? "We couldn’t reach the assistant. Check your connection and try again."
          : "The assistant couldn’t answer right now. Please try again.");
      }
    } finally {
      if (requestRef.current === controller) {
        requestRef.current = null;
        setIsLoading(false);
      }
    }
  };

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        aria-expanded={isOpen}
        aria-controls={isOpen ? panelId : undefined}
        aria-haspopup="dialog"
        onClick={() => isOpen ? closePanel() : setIsOpen(true)}
        className="fixed bottom-5 right-4 z-50 inline-flex min-h-12 items-center gap-2.5 rounded-full border border-[#176b4c] bg-[#176b4c] px-5 py-3 text-sm font-semibold text-white shadow-[0_6px_24px_rgba(24,44,38,0.16)] transition-colors hover:bg-[#12573d] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#176b4c] sm:bottom-6 sm:right-7"
      >
        {isOpen ? <X size={17} aria-hidden="true" /> : <MessageCircle size={17} aria-hidden="true" />}
        {isOpen ? "Close assistant" : "Ask about this report"}
      </button>

      {isOpen && (
        <section
          id={panelId}
          role="dialog"
          aria-labelledby={`${panelId}-title`}
          aria-describedby={`${panelId}-description`}
          className="fixed bottom-[5.5rem] right-4 z-50 flex h-[590px] max-h-[calc(100dvh-7rem)] w-[420px] max-w-[calc(100vw-2rem)] flex-col overflow-hidden rounded-2xl border border-[#e3e9e5] bg-white text-[#182c26] shadow-[0_16px_64px_rgba(24,44,38,0.18)] sm:bottom-24 sm:right-7"
        >
          <header className="flex shrink-0 items-start gap-3 border-b border-[#e3e9e5] px-5 py-5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#edf5ef] text-[#176b4c]">
              <Sparkles size={19} aria-hidden="true" />
            </div>
            <div className="min-w-0 flex-1">
              <h2 id={`${panelId}-title`} className="text-base font-semibold">Report assistant</h2>
              <p id={`${panelId}-description`} className="mt-0.5 text-xs leading-5 text-[#75827c]">AI-assisted explanations of your findings</p>
            </div>
            <button type="button" onClick={closePanel} className="icon-button -mr-1 -mt-1 shrink-0" aria-label="Close report assistant">
              <X size={18} aria-hidden="true" />
            </button>
          </header>

          <div ref={conversationRef} className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-5">
            {messages.length === 0 && (
              <div className="pb-3 pt-3">
                <p className="eyebrow text-[#176b4c]">A closer look</p>
                <h3 className="mt-3 text-[23px] font-semibold leading-8 tracking-tight">Make sense of<br />the evidence.</h3>
                <p className="mt-3 text-sm leading-6 text-[#75827c]">Ask about a verdict, explore a gap in the evidence, or get a concise summary of this report.</p>
                <div className="mt-6 space-y-2">
                  {STARTER_QUESTIONS.map((question) => (
                    <button
                      key={question}
                      type="button"
                      onClick={() => void sendQuestion(question)}
                      className="group flex min-h-11 w-full items-center justify-between gap-3 rounded-xl border border-[#e3e9e5] bg-[#fafbf9] px-3.5 py-3 text-left text-[13px] font-medium leading-5 transition-colors hover:border-[#b8d5c4] hover:bg-[#f0f6f1] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#176b4c]"
                    >
                      {question}
                      <ArrowUpRight size={15} className="shrink-0 text-[#75827c] group-hover:text-[#176b4c]" aria-hidden="true" />
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div role="log" aria-live="polite" aria-relevant="additions" aria-label="Conversation with the report assistant" className="space-y-5">
              {messages.map((message) => (
                <div key={message.id} className={message.role === "user" ? "ml-5" : "mr-2"}>
                  <p className={`mb-2 text-[11px] font-semibold uppercase tracking-[0.08em] ${message.role === "user" ? "text-right text-[#75827c]" : "text-[#176b4c]"}`}>
                    {message.role === "user" ? "You" : "Praman assistant"}
                  </p>
                  <div className={`whitespace-pre-wrap break-words text-sm leading-6 ${message.role === "user" ? "rounded-2xl rounded-tr-sm bg-[#edf5ef] px-4 py-3" : "text-[#3f5149]"}`}>
                    {message.content}
                  </div>
                </div>
              ))}
            </div>

            {isLoading && (
              <div role="status" className="mt-5 flex items-center gap-2 text-xs text-[#75827c]">
                <Loader2 size={15} className="animate-spin text-[#176b4c]" aria-hidden="true" />
                Reading your report…
              </div>
            )}

            {error && (
              <div role="alert" className="mt-5 rounded-xl border border-[#ecd8d0] bg-[#fdf6f2] p-3.5">
                <div className="flex items-start gap-2 text-sm leading-5 text-[#8d4b32]">
                  <CircleAlert size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
                  <p>{error}</p>
                </div>
                <button type="button" onClick={() => void sendQuestion(lastQuestionRef.current, true)} className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-[#8d4b32] underline underline-offset-4">
                  <RotateCcw size={12} aria-hidden="true" /> Try again
                </button>
              </div>
            )}
          </div>

          <form
            className="shrink-0 border-t border-[#e3e9e5] px-4 pb-3 pt-4"
            onSubmit={(event) => { event.preventDefault(); void sendQuestion(input); }}
          >
            <label htmlFor={`${panelId}-question`} className="sr-only">Ask a question about this report</label>
            <div className="flex items-end gap-2 rounded-xl border border-[#d9e2db] bg-[#fafbf9] p-2 focus-within:border-[#176b4c] focus-within:ring-2 focus-within:ring-[#176b4c]/10">
              <textarea
                ref={inputRef}
                id={`${panelId}-question`}
                value={input}
                onChange={(event) => setInput(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
                    event.preventDefault();
                    void sendQuestion(input);
                  }
                }}
                rows={2}
                maxLength={4000}
                placeholder="Ask about this report…"
                className="min-w-0 flex-1 resize-none bg-transparent px-2 py-1 text-sm leading-6 text-[#182c26] outline-none placeholder:text-[#849089]"
              />
              <button type="submit" disabled={!input.trim() || isLoading} aria-label="Send question" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#176b4c] text-white transition-colors hover:bg-[#12573d] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#176b4c] disabled:cursor-not-allowed disabled:bg-[#dce5de] disabled:text-[#86938b]">
                {isLoading ? <Loader2 size={17} className="animate-spin" aria-hidden="true" /> : <ArrowUp size={18} aria-hidden="true" />}
              </button>
            </div>
            <p className="mt-2.5 text-center text-[10px] leading-4 text-[#75827c]">AI can make mistakes. Review the cited sources.</p>
          </form>
        </section>
      )}
    </>
  );
}
