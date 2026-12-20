"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { AgentAnswer } from "@fal-ai/client";
import type { AgentAnswerRequest, AgentApiError, AgentMode, AgentSnapshot, ImageReference } from "@/types/agent";
import { conversationTitle, type Conversation, type HistoryTurn } from "@/lib/agent/history";
import { useConversationHistory } from "./use-conversation-history";

export type ChatTurn = HistoryTurn;

class ApiError extends Error {
  constructor(message: string, public status: number, public code: string) { super(message); }
}
function isStopped(snapshot: AgentSnapshot) {
  return !!snapshot.pendingSubmission || snapshot.pendingInputs.length > 0 || snapshot.phase === "waiting_for_input" || ["completed", "failed", "cancelled", "incomplete"].includes(snapshot.status);
}
async function readResponse(response: Response): Promise<AgentSnapshot> {
  let body: AgentSnapshot | AgentApiError;
  try { body = await response.json(); } catch { throw new ApiError(`The server returned an unreadable response (${response.status}).`, response.status, "unreadable"); }
  if (!response.ok) throw new ApiError("error" in body && body.error?.message ? body.error.message : `The request failed (${response.status}).`, response.status, "error" in body && body.error ? body.error.code : "unknown");
  return body as AgentSnapshot;
}

export function useAgentChat() {
  const history = useConversationHistory();
  const { save: saveConversation, find: findConversation, remove: removeSavedConversation } = history;
  const [turns, setTurns] = useState<ChatTurn[]>([]);
  const turnsRef = useRef<ChatTurn[]>([]);
  const currentRef = useRef<Conversation | null>(null);
  const [currentId, setCurrentId] = useState<string | null>(null);
  const [mode, setMode] = useState<AgentMode | null>(null);
  const [modeError, setModeError] = useState<string | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/agent/mode", { signal: controller.signal, cache: "no-store" }).then(async (response) => {
      const data = await response.json();
      if (!response.ok || (data.mode !== "mock" && data.mode !== "live" && data.mode !== "demo")) throw new Error(data.error?.message || "Could not determine agent mode.");
      setMode(data.mode);
    }).catch((error) => { if (!controller.signal.aborted) setModeError(error instanceof Error ? error.message : "Could not determine agent mode."); });
    return () => controller.abort();
  }, []);
  const updateTurns = useCallback((transform: (current: ChatTurn[]) => ChatTurn[]) => {
    const next = transform(turnsRef.current);
    turnsRef.current = next; setTurns(next);
    if (currentRef.current) {
      const recent = [...next].reverse().find((turn) => turn.snapshot)?.snapshot;
      const updated = { ...currentRef.current, updatedAt: new Date().toISOString(), providerConversationId: recent?.conversationId ?? currentRef.current.providerConversationId, messages: next };
      currentRef.current = updated; saveConversation(updated);
    }
  }, [saveConversation]);
  const [active, setActive] = useState(false);
  const [waiting, setWaiting] = useState(false);
  const activeRef = useRef(false);
  const waitingRef = useRef(false);
  const conversationRef = useRef<string | undefined>(undefined);
  const controllerRef = useRef<AbortController | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const generationRef = useRef(0);
  const nextId = useRef(0);
  const savedAnswerRef = useRef<{ turnId: number; command: AgentAnswerRequest } | null>(null);

  const cancel = useCallback(() => {
    generationRef.current += 1;
    controllerRef.current?.abort();
    controllerRef.current = null;
    if (timerRef.current !== null) clearTimeout(timerRef.current);
    timerRef.current = null;
    activeRef.current = false;
  }, []);
  useEffect(() => () => cancel(), [cancel]);
  const reset = useCallback(() => {
    cancel(); conversationRef.current = undefined; savedAnswerRef.current = null; waitingRef.current = false;
    currentRef.current = null; setCurrentId(null); turnsRef.current = []; setTurns([]); setActive(false); setWaiting(false);
  }, [cancel]);

  const start = useCallback((id: number, operation: (signal: AbortSignal) => Promise<AgentSnapshot>, answerOperation = false) => {
    if (activeRef.current) return false;
    activeRef.current = true; setActive(true);
    const generation = generationRef.current;
    const controller = new AbortController(); controllerRef.current = controller;
    const update = (changes: Partial<ChatTurn>) => {
      if (generation === generationRef.current) updateTurns((current) => current.map((turn) => turn.id === id ? { ...turn, ...changes } : turn));
    };
    const finish = () => {
      if (generation !== generationRef.current) return;
      activeRef.current = false; controllerRef.current = null; setActive(false);
    };
    const observe = async (snapshot: AgentSnapshot): Promise<void> => {
      if (generation !== generationRef.current) return;
      conversationRef.current = snapshot.conversationId;
      const saved = savedAnswerRef.current?.turnId === id ? savedAnswerRef.current.command : null;
      let answeredInputs = turnsRef.current.find((turn) => turn.id === id)?.answeredInputs ?? [];
      if (saved && !snapshot.pendingSubmission && !snapshot.pendingInputs.some((input) => input.id === saved.inputRequestId) && !answeredInputs.some((entry) => entry.key === saved.idempotencyKey)) {
        const input = turnsRef.current.find((turn) => turn.id === id)?.snapshot?.pendingInputs.find((item) => item.id === saved.inputRequestId);
        const summary = saved.answer.kind === "approval" ? (saved.answer.decision === "approve" ? "Approved" : "Rejected") : saved.answer.answers.map((answer) => {
          const question = input?.kind === "clarification" ? input.questions.find((item) => item.id === answer.question_id) : undefined;
          const choices = answer.selected_option_ids.map((optionId) => question?.options.find((option) => option.id === optionId)?.label ?? optionId);
          return `${question?.text ?? "Answer"} ${[...choices, ...(answer.text ? [answer.text] : [])].join(", ")}`;
        }).join(" · ");
        answeredInputs = [...answeredInputs, { key: saved.idempotencyKey, summary }];
      }
      const retrySaved = !!saved && (snapshot.pendingSubmission?.inputRequestId === saved.inputRequestId || snapshot.pendingInputs.some((input) => input.id === saved.inputRequestId));
      const needsInput = !!snapshot.pendingSubmission || snapshot.pendingInputs.length > 0 || snapshot.phase === "waiting_for_input";
      waitingRef.current = needsInput; setWaiting(needsInput);
      if (!retrySaved && (needsInput || ["completed", "failed", "cancelled", "incomplete"].includes(snapshot.status))) savedAnswerRef.current = null;
      update({ snapshot, answeredInputs, unavailable: false, error: null, answerError: snapshot.pendingSubmission ? snapshot.pendingSubmission.error.message : retrySaved ? "The previous answer may not have been acknowledged." : null, retryAnswer: retrySaved, savedAnswer: savedAnswerRef.current?.turnId === id ? savedAnswerRef.current.command : null });
      if (isStopped(snapshot)) { finish(); return; }
      timerRef.current = setTimeout(async () => {
        timerRef.current = null;
        try {
          const response = await fetch(`/api/agent?responseId=${encodeURIComponent(snapshot.responseId)}&mode=${encodeURIComponent(snapshot.mode)}`, { signal: controller.signal, cache: "no-store" });
          await observe(await readResponse(response));
        } catch (error) {
          if (controller.signal.aborted || generation !== generationRef.current) return;
          const canRetryAnswer = savedAnswerRef.current?.turnId === id;
          if (canRetryAnswer) { waitingRef.current = true; setWaiting(true); }
          update({ error: error instanceof TypeError ? "Network error while checking the response. Check your connection." : error instanceof Error ? error.message : "Could not retrieve the response.", retryAnswer: canRetryAnswer });
          finish();
        }
      }, 1500);
    };
    void (async () => {
      try { await observe(await operation(controller.signal)); }
      catch (error) {
        if (controller.signal.aborted || generation !== generationRef.current) return;
        if (answerOperation && error instanceof ApiError && (error.status === 409 || error.status === 404)) {
          const saved = savedAnswerRef.current;
          try {
            if (!saved) throw new Error("No answer is available to refresh.");
            const refreshed = await fetch(`/api/agent?responseId=${encodeURIComponent(saved.command.responseId)}&mode=${encodeURIComponent(currentRef.current?.mode ?? "")}`, { signal: controller.signal, cache: "no-store" });
            const latest = await readResponse(refreshed);
            await observe(latest);
            if (!latest.pendingSubmission) update({ answerError: "The input changed. The latest response is shown below.", retryAnswer: false });
            return;
          } catch (refreshError) {
            if (controller.signal.aborted || generation !== generationRef.current) return;
            update({ answerError: refreshError instanceof Error ? `Could not refresh the response: ${refreshError.message}` : "Could not refresh the response.", retryAnswer: true });
            finish(); return;
          }
        }
        const message = error instanceof TypeError ? "Network error. Check your connection." : error instanceof Error ? error.message : "The request could not be completed.";
        if (answerOperation) {
          const invalid = error instanceof ApiError && error.code === "invalid_answer";
          if (invalid) savedAnswerRef.current = null;
          update({ answerError: message, retryAnswer: !invalid, savedAnswer: invalid ? null : savedAnswerRef.current?.command });
        } else update({ error: message, unavailable: true });
        finish();
      }
    })();
    return true;
  }, [updateTurns]);

  const submit = useCallback((prompt: string, reference?: ImageReference) => {
    if (activeRef.current || waitingRef.current || !prompt.trim() || !history.ready || !mode || (currentRef.current && currentRef.current.mode !== mode)) return false;
    if (mode === "demo" && reference) return false;
    if (reference && (!conversationRef.current || !turnsRef.current.some((turn) => turn.snapshot?.artifacts.some((artifact) => artifact.id === reference.artifactId)))) return false;
    if (!currentRef.current) {
      const now = new Date().toISOString();
      currentRef.current = { id: crypto.randomUUID(), title: conversationTitle(prompt), createdAt: now, updatedAt: now, providerConversationId: null, mode, messages: [] };
      setCurrentId(currentRef.current.id);
    }
    const id = ++nextId.current;
    updateTurns((current) => [...current, { id, prompt, snapshot: null, error: null, ...(reference ? { reference } : {}) }]);
    return start(id, async (signal) => readResponse(await fetch("/api/agent", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ prompt, ...(reference ? { artifactId: reference.artifactId } : {}), expectedMode: mode, ...(conversationRef.current ? { conversationId: conversationRef.current } : {}) }), signal })));
  }, [start, updateTurns, history.ready, mode]);

  const answer = useCallback((turnId: number, responseId: string, inputRequestId: string, value: AgentAnswer) => {
    if (activeRef.current || savedAnswerRef.current || !mode || mode === "demo" || currentRef.current?.mode !== mode) return false;
    const command: AgentAnswerRequest = { responseId, inputRequestId, answer: value, idempotencyKey: crypto.randomUUID() };
    savedAnswerRef.current = { turnId, command };
    updateTurns((current) => current.map((turn) => turn.id === turnId ? { ...turn, answerError: null, retryAnswer: false, savedAnswer: command } : turn));
    return start(turnId, async (signal) => readResponse(await fetch("/api/agent/answer", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...command, expectedMode: currentRef.current?.mode }), signal })), true);
  }, [start, updateTurns, mode]);
  const retryAnswer = useCallback((turnId: number) => {
    const saved = savedAnswerRef.current;
    if (!saved || saved.turnId !== turnId || activeRef.current || !mode || mode === "demo" || currentRef.current?.mode !== mode) return false;
    updateTurns((current) => current.map((turn) => turn.id === turnId ? { ...turn, answerError: null, retryAnswer: false } : turn));
    return start(turnId, async (signal) => readResponse(await fetch("/api/agent/answer", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...saved.command, expectedMode: currentRef.current?.mode }), signal })), true);
  }, [start, updateTurns, mode]);

  const open = useCallback((id: string) => {
    const conversation = findConversation(id);
    if (!conversation) return;
    cancel(); currentRef.current = conversation; setCurrentId(id);
    conversationRef.current = conversation.providerConversationId ?? undefined;
    nextId.current = Math.max(0, ...conversation.messages.map((turn) => turn.id));
    const restored = conversation.messages.map((turn) => ({ ...turn, retryAnswer: false, unavailable: false, ...(turn.snapshot === null && !turn.error ? { error: "This request was interrupted before a response ID was received. Its remote state is unknown." } : {}) }));
    turnsRef.current = restored; setTurns(restored); setActive(false);
    const last = restored[restored.length - 1];
    savedAnswerRef.current = last?.savedAnswer ? { turnId: last.id, command: last.savedAnswer } : null;
    const needsRefresh = !!last?.snapshot && (!isStopped(last.snapshot) || last.snapshot.phase === "waiting_for_input" || !!last.snapshot.pendingSubmission || !!last.savedAnswer);
    waitingRef.current = needsRefresh; setWaiting(needsRefresh);
    if (needsRefresh && last.snapshot) {
      if (!mode || mode !== conversation.mode) {
        updateTurns((items) => items.map((turn) => turn.id === last.id ? { ...turn, unavailable: true, error: "This response belongs to a different agent mode or the current mode is unavailable." } : turn));
        return;
      }
      updateTurns((items) => items.map((turn) => turn.id === last.id ? { ...turn, error: "Checking the interrupted response. No new request will be submitted.", unavailable: true } : turn));
      const snapshot = last.snapshot;
      start(last.id, async (signal) => readResponse(await fetch(`/api/agent?responseId=${encodeURIComponent(snapshot.responseId)}&mode=${encodeURIComponent(conversation.mode)}`, { signal, cache: "no-store" })));
    }
  }, [cancel, findConversation, mode, start, updateTurns]);
  const removeConversation = useCallback((id: string) => { if (currentRef.current?.id === id) reset(); removeSavedConversation(id); }, [removeSavedConversation, reset]);
  const currentConversation = history.conversations.find((item) => item.id === currentId);
  const modeMismatch = !!currentConversation && !!mode && currentConversation.mode !== mode;
  return { turns, active, waiting, submit, reset, answer, retryAnswer, conversations: history.conversations, historyReady: history.ready, storageError: history.storageError, currentId, currentTitle: currentConversation?.title, open, removeConversation, mode, modeError, modeMismatch };
}
