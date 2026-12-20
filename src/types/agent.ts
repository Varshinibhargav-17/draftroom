import type { AgentAnswer, AgentArtifact, AgentInputRequest, AgentStatus } from "@fal-ai/client";

export type AgentMode = "mock" | "live" | "demo";

export type AgentPhase = "queued" | "running" | "waiting_for_input" | "cancelling" | "finished";

/** Provider artifacts and input requests retain their SDK fields, including file URLs and questions. */
export interface AgentSnapshot {
  mode: AgentMode;
  simulated: boolean;
  responseId: string;
  conversationId: string;
  status: AgentStatus;
  phase: AgentPhase;
  assistantText: string;
  artifacts: AgentArtifact[];
  pendingInputs: AgentInputRequest[];
  error: { code: string; message: string } | null;
  pendingSubmission?: { inputRequestId: string; error: { code: string; message: string } };
}

export interface AgentApiError {
  error: { code: string; message: string };
}

export interface AgentAnswerRequest {
  responseId: string;
  inputRequestId: string;
  answer: AgentAnswer;
  idempotencyKey: string;
}

export interface ImageReference {
  artifactId: string;
  url: string;
  simulated: boolean;
}
