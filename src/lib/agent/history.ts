import type { AgentAnswerRequest, AgentMode, AgentSnapshot, ImageReference } from "@/types/agent";

export interface HistoryTurn {
  id: number;
  prompt: string;
  snapshot: AgentSnapshot | null;
  error: string | null;
  answerError?: string | null;
  retryAnswer?: boolean;
  savedAnswer?: AgentAnswerRequest | null;
  unavailable?: boolean;
  reference?: ImageReference;
  answeredInputs?: { key: string; summary: string }[];
}
export interface Conversation {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  providerConversationId: string | null;
  mode: AgentMode;
  messages: HistoryTurn[];
}
export const HISTORY_KEY = "draftroom.cloudflare-demo.conversations.v1";

type Obj = Record<string, unknown>;
function obj(value: unknown): value is Obj { return !!value && typeof value === "object" && !Array.isArray(value); }
function string(value: unknown): value is string { return typeof value === "string" && value.length > 0; }
function snapshotValid(value: unknown, mode: string): boolean {
  if (!obj(value) || value.mode !== mode || typeof value.simulated !== "boolean" || !string(value.responseId) || !string(value.conversationId) || !["queued", "in_progress", "completed", "incomplete", "failed", "cancelled"].includes(value.status as string) || !["queued", "running", "waiting_for_input", "cancelling", "finished"].includes(value.phase as string) || typeof value.assistantText !== "string" || !Array.isArray(value.artifacts) || !Array.isArray(value.pendingInputs) || !(value.error === null || (obj(value.error) && string(value.error.message)))) return false;
  if (!value.artifacts.every((a: unknown) => obj(a) && string(a.id) && (a.files === undefined || (Array.isArray(a.files) && a.files.every((f: unknown) => obj(f) && string(f.url) && string(f.mime_type) && string(f.role)))))) return false;
  if (!value.pendingInputs.every((input: unknown) => obj(input) && string(input.id) && typeof input.prompt === "string" && (input.kind === "approval" ? Array.isArray(input.accepted_answers) && obj(input.target) : input.kind === "clarification" && Array.isArray(input.questions) && input.questions.every((q: unknown) => obj(q) && string(q.id) && typeof q.text === "string" && typeof q.multiple === "boolean" && typeof q.allow_text === "boolean" && Array.isArray(q.options) && q.options.every((o: unknown) => obj(o) && string(o.id) && typeof o.label === "string"))))) return false;
  return value.pendingSubmission === undefined || (obj(value.pendingSubmission) && string(value.pendingSubmission.inputRequestId) && obj(value.pendingSubmission.error) && typeof value.pendingSubmission.error.message === "string");
}
function conversationValid(value: unknown): value is Conversation {
  if (!obj(value) || !string(value.id) || !string(value.title) || !string(value.createdAt) || !string(value.updatedAt) || !Number.isFinite(Date.parse(value.createdAt)) || !Number.isFinite(Date.parse(value.updatedAt)) || !(value.mode === "mock" || value.mode === "live" || value.mode === "demo") || !(value.providerConversationId === null || string(value.providerConversationId)) || !Array.isArray(value.messages)) return false;
  const mode = value.mode;
  return value.messages.every((turn: unknown) => obj(turn) && Number.isSafeInteger(turn.id) && typeof turn.prompt === "string" && (turn.error === null || typeof turn.error === "string") && (turn.snapshot === null || snapshotValid(turn.snapshot, mode)) && (turn.reference === undefined || (obj(turn.reference) && string(turn.reference.artifactId) && string(turn.reference.url) && typeof turn.reference.simulated === "boolean")) && (turn.answeredInputs === undefined || (Array.isArray(turn.answeredInputs) && turn.answeredInputs.every((entry: unknown) => obj(entry) && string(entry.key) && typeof entry.summary === "string"))) && (turn.savedAnswer == null || (obj(turn.savedAnswer) && string(turn.savedAnswer.responseId) && string(turn.savedAnswer.inputRequestId) && string(turn.savedAnswer.idempotencyKey) && obj(turn.savedAnswer.answer))));
}
export function parseHistory(raw: string | null): Conversation[] {
  if (raw === null) return [];
  const data: unknown = JSON.parse(raw);
  if (!obj(data) || data.version !== 1 || !Array.isArray(data.conversations) || !data.conversations.every(conversationValid)) throw new Error("Invalid or unsupported conversation history.");
  return data.conversations.sort((a: Conversation, b: Conversation) => b.updatedAt.localeCompare(a.updatedAt));
}
export function serializeHistory(conversations: Conversation[]): string { return JSON.stringify({ version: 1, conversations }); }
export function conversationTitle(prompt: string): string {
  const text = prompt.trim().replace(/\s+/g, " ");
  return text.length > 48 ? `${text.slice(0, 45).trimEnd()}…` : text;
}
