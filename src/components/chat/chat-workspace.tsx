"use client";

import { ArrowRight, ArrowUp, ImagePlus, Lightbulb, PanelLeftOpen, PenLine, Sparkles, X } from "lucide-react";
import { useEffect, useLayoutEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { Sidebar } from "@/components/sidebar/sidebar";
import { ChatResponse } from "@/components/chat/chat-response";
import { useAgentChat } from "@/hooks/use-agent-chat";
import type { ImageReference } from "@/types/agent";

const starters = [
  { icon: Lightbulb, title: "Explore an idea", prompt: "Help me explore a visual direction for a new idea.", demoPrompt: "Create an image of an imaginative concept for a new creative idea." },
  { icon: ImagePlus, title: "Create an image", prompt: "Create an image of a sunlit reading nook with warm, natural textures.", demoPrompt: "Create an image of a sunlit reading nook with warm, natural textures." },
  { icon: PenLine, title: "Refine a concept", prompt: "Help me refine a visual concept and suggest ways to make it stronger.", demoPrompt: "Create a polished image of a thoughtful visual concept with balanced composition and detail." },
];

export function ChatWorkspace() {
  const [sidebarOpen, setSidebarOpen] = useState<boolean | null>(null);
  const [draft, setDraft] = useState("");
  const [reference, setReference] = useState<ImageReference | null>(null);
  const [previewFailed, setPreviewFailed] = useState(false);
  const { turns, active, waiting, submit: submitPrompt, reset, answer, retryAnswer, conversations, historyReady, storageError, currentId, currentTitle, open, removeConversation, mode, modeError, modeMismatch } = useAgentChat();
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const nearBottomRef = useRef(true);

  useLayoutEffect(() => {
    const container = scrollRef.current;
    if (container && nearBottomRef.current) container.scrollTop = container.scrollHeight;
  }, [turns, currentId]);

  useEffect(() => {
    const content = contentRef.current;
    if (!content) return;
    const observer = new ResizeObserver(() => {
      const container = scrollRef.current;
      if (container && nearBottomRef.current) container.scrollTop = container.scrollHeight;
    });
    observer.observe(content);
    return () => observer.disconnect();
  }, []);

  function newChat() {
    setDraft("");
    setReference(null);
    nearBottomRef.current = true;
    reset();
    textareaRef.current?.focus();
  }

  function submit(event?: FormEvent<HTMLFormElement>) {
    event?.preventDefault();
    const message = draft.trim();
    if (!message || !submitPrompt(message, reference ?? undefined)) return;
    setDraft("");
    setReference(null);
    textareaRef.current?.focus();
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      submit();
    }
  }

  return (
    <div className="flex h-[100dvh] min-h-[480px] overflow-hidden bg-[#f8f7f4] font-sans text-[#222622]">
      {sidebarOpen !== false && <div className={`fixed inset-0 z-20 md:static md:z-auto ${sidebarOpen === null ? "hidden md:flex" : "flex"}`}><Sidebar conversations={conversations} currentId={currentId} ready={historyReady} onOpen={(id) => { setDraft(""); setReference(null); nearBottomRef.current = true; open(id); if (window.innerWidth < 768) setSidebarOpen(false); }} onDelete={(id) => { if (id === currentId) setReference(null); removeConversation(id); }} onClose={() => setSidebarOpen(false)} onNewChat={() => { newChat(); if (window.innerWidth < 768) setSidebarOpen(false); }} /><button type="button" aria-label="Close sidebar" onClick={() => setSidebarOpen(false)} className="h-full flex-1 bg-black/25 md:hidden" /></div>}
      <main className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-[72px] shrink-0 items-center justify-between border-b border-[#e9e9e3] px-5 sm:px-9">
          <div className="flex items-center gap-3">
            {sidebarOpen !== true && <button type="button" onClick={() => setSidebarOpen(true)} aria-label="Open sidebar" aria-controls="sidebar" aria-expanded={false} className={`${sidebarOpen === null ? "md:hidden " : ""}rounded-md p-2 text-[#69736a] hover:bg-[#edeee9] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#243d35]`}><PanelLeftOpen size={20} strokeWidth={1.7} /></button>}
            <span className="text-[13px] font-medium text-[#4c554d]">{currentTitle || "New conversation"}</span>
          </div>
          <span className="text-right text-[11px] leading-4 text-[#69796d]">{mode === "mock" ? "Mock mode · No AI media is generated" : mode === "demo" ? "" : mode === "live" ? "Live mode" : modeError ? "Mode unavailable" : "Checking mode…"}</span>
        </header>

        <div ref={scrollRef} onScroll={(event) => { const container = event.currentTarget; nearBottomRef.current = container.scrollHeight - container.scrollTop - container.clientHeight <= 80; }} className="flex min-h-0 flex-1 flex-col overflow-y-auto">
          <div ref={contentRef} className="flex min-h-full flex-1 flex-col">
          {(storageError || modeError || modeMismatch) && <p role="status" className="mx-auto mt-4 w-full max-w-[680px] px-6 text-xs leading-5 text-[#95604f]">{storageError || modeError || "This conversation belongs to a different agent mode. Switch the server mode or start a new chat."}</p>}
          {turns.length === 0 ? (
            <div className="mx-auto flex w-full max-w-[760px] flex-1 flex-col justify-center px-6 pb-8 pt-16 sm:px-10 sm:pb-14">
              <div className="mb-7 flex h-12 w-12 items-center justify-center rounded-2xl border border-[#dce3db] bg-[#edf2eb] text-[#365749]"><Sparkles size={21} strokeWidth={1.5} /></div>
              <h1 className="text-[35px] font-medium leading-[1.15] tracking-[-0.055em] text-[#24352c] sm:text-[48px]">Start with an idea.</h1>
              <p className="mt-4 max-w-md text-[15px] leading-7 text-[#7a8279]">{mode === "demo" ? "Create images through conversation. Describe what you have in mind to get started." : "Create and refine images through conversation. Describe what you have in mind to get started."}</p>
              <div className="mt-12 border-t border-[#e3e5de] pt-5">
                <p className="text-[11px] font-medium text-[#8a9188]">Not sure where to begin? Try one of these</p>
                <div className="mt-3 grid gap-2 sm:grid-cols-3">
                  {starters.map(({ icon: Icon, title, prompt, demoPrompt }) => <button key={title} type="button" disabled={mode === "demo" && (!historyReady || active || waiting || modeMismatch)} onClick={() => { if (mode === "demo") { if (submitPrompt(demoPrompt)) { setDraft(""); setReference(null); } } else { setDraft(prompt); textareaRef.current?.focus(); } }} className="group flex min-h-[72px] items-center gap-3 rounded-xl border border-[#e5e7e0] bg-white/60 px-4 text-left transition hover:border-[#b9c8ba] hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#243d35]"><Icon size={17} strokeWidth={1.6} className="shrink-0 text-[#748a79]" /><span className="flex-1 text-[12px] font-medium text-[#4d5a4f]">{title}</span><ArrowRight size={14} className="text-[#a6afa5] transition group-hover:translate-x-0.5" /></button>)}
                </div>
              </div>
            </div>
          ) : (
            <div aria-live="polite" className="mx-auto w-full max-w-[760px] flex-1 space-y-8 px-6 py-12 sm:px-10">
              {turns.map((turn) => <div key={turn.id} className="space-y-5"><div className="ml-auto w-fit max-w-[90%] whitespace-pre-wrap rounded-2xl rounded-tr-sm bg-[#e8ede6] px-5 py-3.5 text-sm leading-6 text-[#283a2f]">{turn.reference && <span className="mb-1 block text-xs text-[#63796a]">{turn.reference.simulated ? "Reference: simulated test asset" : "Image reference attached"}</span>}{turn.prompt}</div><ChatResponse turn={turn} demoMode={mode === "demo"} active={active || modeMismatch || !mode} onRefine={(image) => { setPreviewFailed(false); setReference(image); textareaRef.current?.focus(); }} onAnswer={(responseId, inputId, value) => { answer(turn.id, responseId, inputId, value); }} onRetry={() => { retryAnswer(turn.id); }} /></div>)}
            </div>
          )}
          </div>
        </div>

        <div className="shrink-0 px-4 pb-4 sm:px-10 sm:pb-6">
          <form onSubmit={submit} className="mx-auto max-w-[680px] rounded-2xl border border-[#dfe3db] bg-white p-3 shadow-[0_4px_20px_rgba(35,48,37,0.04)] focus-within:border-[#a9bbae]">
            {reference && <div className="mb-2 flex w-fit max-w-full items-center gap-3 rounded-lg border border-[#e3e5de] bg-[#f8faf7] p-2">
              {previewFailed ? <span className="text-xs text-[#866c5b]">Preview unavailable</span> : <>
                {/* The selected provider URL may be temporary. */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={reference.url} alt={reference.simulated ? "Selected simulated test asset" : "Selected image reference"} onError={() => setPreviewFailed(true)} className="h-12 w-12 rounded-md object-cover" />
              </>}
              <span className="text-xs text-[#566359]">{reference.simulated ? "Simulated test reference" : "Image reference"}</span>
              <button type="button" onClick={() => setReference(null)} aria-label="Remove image reference" className="rounded-md p-1.5 text-[#69736a] hover:bg-[#e7ede6] focus-visible:outline-2 focus-visible:outline-[#243d35]"><X size={16} /></button>
            </div>}
            <label htmlFor="prompt" className="sr-only">Describe your idea</label>
            <textarea ref={textareaRef} id="prompt" value={draft} onChange={(event) => setDraft(event.target.value)} onKeyDown={handleKeyDown} rows={2} placeholder="Describe what you’d like to create..." className="max-h-36 min-h-[56px] w-full resize-y bg-transparent px-2 pt-1.5 text-sm leading-6 text-[#27342b] outline-none placeholder:text-[#a5aba3]" />
            <div className="flex justify-end pt-2"><button type="submit" disabled={active || waiting || modeMismatch || !mode || !historyReady || !draft.trim()} aria-label="Send message" className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#243d35] text-white transition hover:bg-[#345648] disabled:bg-[#dfe5dd] disabled:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#243d35]"><ArrowUp size={18} /></button></div>
          </form>
          <p className="mt-3 text-center text-[10px] text-[#a3a9a1]">Enter to send · Shift + Enter for a new line</p>
        </div>
      </main>
    </div>
  );
}
