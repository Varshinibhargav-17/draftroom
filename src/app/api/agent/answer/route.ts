import { AgentRequestError } from "@fal-ai/client";
import { validAnswer } from "@/lib/agent/answers";
import { answerLiveResponse } from "@/lib/fal/agent";
import { answerMockResponse } from "@/lib/mock/agent";
import type { AgentAnswerRequest } from "@/types/agent";

function fail(status: number, code: string, message: string) {
  return Response.json({ error: { code, message } }, { status, headers: { "Cache-Control": "no-store" } });
}
function validId(value: unknown): value is string {
  return typeof value === "string" && value.length > 0 && value.length <= 200 && /^[A-Za-z0-9_-]+$/.test(value);
}
export async function POST(request: Request): Promise<Response> {
  const mode = process.env.AGENT_MODE;
  if (mode === "demo") return fail(400, "unsupported", "Cloudflare demo does not support clarification or approval actions.");
  if (mode !== "mock" && mode !== "live") return fail(503, "missing_configuration", "Set AGENT_MODE to mock, live, or demo.");
  let body: unknown;
  try { body = await request.json(); } catch { return fail(400, "invalid_json", "A JSON request body is required."); }
  if (!body || typeof body !== "object" || Array.isArray(body)) return fail(400, "invalid_request", "A JSON object is required.");
  const { responseId, inputRequestId, answer, idempotencyKey, expectedMode } = body as Record<string, unknown>;
  if (expectedMode !== undefined && expectedMode !== mode) return fail(409, "mode_mismatch", "This conversation belongs to a different agent mode.");
  if (!validId(responseId) || !validId(inputRequestId) || typeof idempotencyKey !== "string" || !idempotencyKey.trim() || idempotencyKey.length > 200 || /[\r\n]/.test(idempotencyKey) || !validAnswer(answer)) return fail(400, "invalid_answer", "A valid response ID, input request ID, answer and idempotency key are required.");
  const command: AgentAnswerRequest = { responseId, inputRequestId, answer, idempotencyKey };
  if (mode === "mock") {
    const result = answerMockResponse(command);
    if (result.error === "not_found") return fail(404, "response_not_found", "The response was not found.");
    if (result.error === "stale") return fail(409, "stale_input", "This input request is no longer pending.");
    if (result.error === "key_conflict") return fail(409, "idempotency_conflict", "This idempotency key was already used for a different answer.");
    if (result.error === "invalid") return fail(400, "invalid_answer", "The answer does not match the pending input.");
    return Response.json(result.snapshot, { headers: { "Cache-Control": "no-store" } });
  }
  if (!process.env.FAL_KEY?.trim()) return fail(503, "missing_configuration", "FAL_KEY is required when AGENT_MODE is live.");
  try {
    const snapshot = await answerLiveResponse(command);
    return Response.json(snapshot, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (error instanceof AgentRequestError) {
      if (error.status === 409) return fail(409, "stale_input", "The input may no longer be pending. Refreshing the response is required.");
      if (error.status === 400 || error.status === 422) return fail(400, "invalid_answer", "The provider rejected the answer. Check the pending input.");
      if (error.status === 401 || error.status === 403) return fail(502, "fal_authentication_error", "fal rejected the server credentials or permissions.");
      if (error.status === 402) return fail(402, "insufficient_credits", "The fal account has insufficient credits.");
      if (error.status === 404) return fail(404, "response_not_found", "The response or input was not found.");
    }
    return fail(502, "answer_uncertain", "The answer may not have been acknowledged. Retry using the same answer.");
  }
}
