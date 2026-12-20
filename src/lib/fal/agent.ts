import { createFalClient, type AgentResponseView } from "@fal-ai/client";
import { buildAgentRequest } from "./request";
import type { AgentAnswerRequest, AgentSnapshot } from "@/types/agent";

function client() {
  const credentials = process.env.FAL_KEY?.trim();
  if (!credentials) throw new Error("FAL_KEY is required when AGENT_MODE is live.");
  return createFalClient({ credentials }).agent;
}

function normalize(response: AgentResponseView): AgentSnapshot {
  return {
    mode: "live",
    simulated: false,
    responseId: response.id,
    conversationId: response.fal.conversation_id,
    status: response.status,
    phase: response.fal.phase,
    assistantText: response.output_text,
    artifacts: response.artifacts,
    pendingInputs: response.pending_inputs,
    error: response.error,
    ...(response.fal.pending_submission ? { pendingSubmission: { inputRequestId: response.fal.pending_submission.input_request_id, error: response.fal.pending_submission.error } } : {}),
  };
}

export async function createLiveResponse(prompt: string, conversationId?: string, artifactId?: string): Promise<AgentSnapshot> {
  return normalize(await client().responses.create(buildAgentRequest(prompt, conversationId, artifactId)));
}

export async function retrieveLiveResponse(responseId: string): Promise<AgentSnapshot> {
  return normalize(await client().responses.retrieve(responseId));
}

export async function answerLiveResponse(request: AgentAnswerRequest): Promise<AgentSnapshot> {
  return normalize(await client().responses.answer(request.responseId, { input_request_id: request.inputRequestId, answer: request.answer }, { idempotencyKey: request.idempotencyKey }));
}
