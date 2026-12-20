"use client";

import { useEffect, useState } from "react";
import type { AgentSnapshot, ImageReference } from "@/types/agent";
import type { ChatTurn } from "@/hooks/use-agent-chat";
import type { AgentAnswer } from "@fal-ai/client";
import { PendingInput } from "./pending-input";

function ImageFile({ file, artifactId, simulated, demo, allowRefine, onRefine }: { file: NonNullable<AgentSnapshot["artifacts"][number]["files"]>[number]; artifactId: string; simulated: boolean; demo: boolean; allowRefine: boolean; onRefine: (reference: ImageReference) => void }) {
  const [unavailable, setUnavailable] = useState(false);
  const [downloadError, setDownloadError] = useState("");
  const [downloading, setDownloading] = useState(false);
  const [expired, setExpired] = useState(false);
  useEffect(() => {
    if (!file.url_expires_at) return;
    const expiresAt = Date.parse(file.url_expires_at);
    if (!Number.isFinite(expiresAt)) return;
    let timer: ReturnType<typeof setTimeout>;
    function schedule() {
      const remaining = expiresAt - Date.now();
      if (remaining <= 0) { setExpired(true); return; }
      timer = setTimeout(schedule, Math.min(remaining, 2147483647));
    }
    timer = setTimeout(schedule, 0);
    return () => clearTimeout(timer);
  }, [file.url_expires_at]);
  let safeUrl = (simulated && file.url === "/mock-media-sample.svg") || (demo && /^\/api\/demo\/media\?id=[0-9a-f-]{36}$/i.test(file.url));
  try { safeUrl ||= ["https:", "http:"].includes(new URL(file.url).protocol); } catch { /* Invalid media URL. */ }

  async function download() {
    setDownloadError("");
    setDownloading(true);
    try {
      const response = await fetch(file.url);
      if (!response.ok) throw new Error();
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `draftroom-image.${(file.mime_type === "image/svg+xml" ? "svg" : file.mime_type.split("/")[1]?.replace(/[^a-z0-9]/gi, "")) || "png"}`;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch {
      setDownloadError("Download unavailable. The image may have expired or the server may not allow downloads.");
    } finally { setDownloading(false); }
  }

  if (!safeUrl || expired || unavailable) return <p className="mt-3 text-sm text-[#866c5b]">This image is unavailable or its link has expired.</p>;
  return <div className="mt-4 max-w-md">
    {/* Provider URLs are dynamic and may expire, so render them directly. */}
    {/* eslint-disable-next-line @next/next/no-img-element */}
    <img src={file.url} alt={simulated ? "Simulated local test image" : "Image returned by Draftroom"} onError={() => setUnavailable(true)} className="max-h-[400px] w-auto max-w-full rounded-xl border border-[#e3e5de] object-contain" />
    <div className="mt-2 flex flex-wrap gap-4 text-xs font-medium text-[#365749]">{allowRefine && <button type="button" onClick={() => onRefine({ artifactId, url: file.url, simulated })} className="underline underline-offset-4">Refine image</button>}<a href={file.url} target="_blank" rel="noreferrer" className="underline underline-offset-4">Open image</a><button type="button" onClick={download} disabled={downloading} className="underline underline-offset-4 disabled:opacity-50">{downloading ? "Downloading…" : "Download"}</button></div>
    {downloadError && <p role="status" className="mt-2 text-xs text-[#866c5b]">{downloadError}</p>}
  </div>;
}

function statusText(turn: ChatTurn): string | null {
  const snapshot = turn.snapshot;
  if (turn.error) return null;
  if (!snapshot) return "Sending your request…";
  if (snapshot.pendingSubmission) return "Your answer was saved, but the agent could not resume.";
  if (snapshot.pendingInputs.length || snapshot.phase === "waiting_for_input") return "Waiting for your input.";
  if (snapshot.status === "queued") return "Queued. Your request is waiting to start.";
  if (snapshot.status === "in_progress") return snapshot.phase === "cancelling" ? "Cancelling the request…" : "Working on your request…";
  if (snapshot.status === "failed") return "The request failed.";
  if (snapshot.status === "cancelled") return "The request was cancelled.";
  if (snapshot.status === "incomplete") return "The request ended before it was complete.";
  if (!snapshot.assistantText && !snapshot.artifacts.length) return "The request completed without a message or image.";
  return null;
}

export function ChatResponse({ turn, active, demoMode, onAnswer, onRetry, onRefine }: { turn: ChatTurn; active: boolean; demoMode: boolean; onRefine: (reference: ImageReference) => void; onAnswer: (responseId: string, inputId: string, answer: AgentAnswer) => void; onRetry: () => void }) {
  const snapshot = turn.snapshot;
  const status = statusText(turn);
  return <div className="flex gap-3"><span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#243d35] text-xs font-semibold text-white">d.</span><div className="min-w-0"><p className="text-xs font-semibold text-[#34483a]">Draftroom {snapshot?.simulated && <span className="font-normal text-[#7b897d]">· Simulated test response</span>}</p>
    {snapshot?.assistantText && <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-[#566359]">{snapshot.mode === "demo" && snapshot.assistantText === "Image generated with Cloudflare Workers AI." ? "Here's your image." : snapshot.assistantText}</p>}
    {status && <p className="mt-2 text-sm leading-6 text-[#737d73]">{status}</p>}
    {turn.answeredInputs?.map((entry) => <p key={entry.key} className="mt-2 text-xs leading-5 text-[#737d73]">Your response: {entry.summary.replaceAll(" ? ", " · ")}</p>)}
    {!demoMode && snapshot?.mode !== "demo" && snapshot?.pendingInputs.map((input) => <PendingInput key={input.id} input={input} disabled={active || !!turn.retryAnswer || !!turn.unavailable} onAnswer={(answer) => onAnswer(snapshot.responseId, input.id, answer)} />)}
    {turn.answerError && <p role="alert" className="mt-2 text-sm leading-6 text-[#95604f]">{turn.answerError}</p>}
    {!demoMode && snapshot?.mode !== "demo" && turn.retryAnswer && <div className="mt-3"><p className="text-xs text-[#737d73]">Retry uses the same answer and idempotency key.</p><button type="button" disabled={active} onClick={onRetry} className="mt-2 rounded-lg border border-[#cfd8ce] px-3 py-2 text-xs font-medium text-[#365749] disabled:opacity-50">{active ? "Sending…" : "Retry answer"}</button></div>}
    {snapshot?.error && <p className="mt-2 text-sm text-[#95604f]">{snapshot.error.message}</p>}
    {turn.error && <p role="alert" className="mt-2 text-sm leading-6 text-[#95604f]">{turn.error} The request will not be sent again automatically.</p>}
    {snapshot?.artifacts.map((artifact) => {
      const files = artifact.files?.filter((file) => file.mime_type.startsWith("image/")) ?? [];
      if (artifact.media_type !== "image" && files.length === 0) return null;
      return <div key={`${artifact.id}-${artifact.revision}`}>{files.length ? files.map((file, index) => <ImageFile key={`${file.role}-${index}-${file.url}`} file={file} artifactId={artifact.id} simulated={snapshot.simulated} demo={snapshot.mode === "demo"} allowRefine={!demoMode && snapshot.mode !== "demo"} onRefine={onRefine} />) : <p className="mt-3 text-sm text-[#866c5b]">This image has no available file.</p>}</div>;
    })}
  </div></div>;
}
