import { createDemoResponse, DemoError } from "@/lib/cloudflare/agent";
import { getDemoResponse } from "@/lib/cloudflare/store";
import { AgentRequestError } from "@fal-ai/client";
import { createLiveResponse, retrieveLiveResponse } from "@/lib/fal/agent";
import { createMockResponse, retrieveMockResponse, hasMockArtifact } from "@/lib/mock/agent";
import type { AgentApiError } from "@/types/agent";



function fail(status: number, code: string, message: string): Response {
  return Response.json({ error: { code, message } } satisfies AgentApiError, { status, headers: { "Cache-Control": "no-store" } });
}

function mode(): "mock" | "live" | "demo" | null {
  return process.env.AGENT_MODE === "mock" || process.env.AGENT_MODE === "live" || process.env.AGENT_MODE === "demo" ? process.env.AGENT_MODE : null;
}

function validId(value: unknown): value is string {
  return typeof value === "string" && value.length > 0 && value.length <= 200 && /^[A-Za-z0-9_-]+$/.test(value);
}

function handleError(error: unknown): Response {
  if (error instanceof DemoError) return fail(error.status, error.code, error.message);
  if (error instanceof AgentRequestError) {
    if (error.status === 401 || error.status === 403) return fail(502, "fal_authentication_error", "fal rejected the credentials, permissions, or access to the required generation review setting.");
    if (error.status === 402) return fail(402, "insufficient_credits", "The fal account has insufficient credits.");
    if (error.status === 404) return fail(404, "response_not_found", "The requested fal resource was not found.");
    return fail(502, "fal_request_failed", "The fal Agent request failed. Please try again later.");
  }
  if (mode() === "live" && !process.env.FAL_KEY?.trim()) return fail(503, "missing_configuration", "FAL_KEY is required when AGENT_MODE is live.");
  return fail(500, "internal_error", "The agent request could not be processed.");
}

export async function POST(request: Request): Promise<Response> {
  const selectedMode = mode();
  if (!selectedMode) return fail(503, "missing_configuration", "Set AGENT_MODE to mock, live, or demo.");
  let body: unknown;
  try { body = await request.json(); } catch { return fail(400, "invalid_json", "A JSON request body is required."); }
  if (!body || typeof body !== "object" || Array.isArray(body)) return fail(400, "invalid_request", "A JSON object is required.");
  const { prompt, conversationId, artifactId, expectedMode } = body as Record<string, unknown>;
  if (expectedMode !== undefined && expectedMode !== selectedMode) return fail(409, "mode_mismatch", "This conversation belongs to a different agent mode.");
  if (typeof prompt !== "string" || !prompt.trim() || prompt.trim().length > 100000) return fail(400, "invalid_prompt", "Prompt must contain 1 to 100,000 characters.");
  if (selectedMode === "demo" && prompt.trim().length > 2048) return fail(400, "invalid_prompt", "Cloudflare demo prompts must be 2,048 characters or fewer.");
  if (selectedMode === "demo" && artifactId !== undefined) return fail(400, "unsupported", "Cloudflare demo does not support image refinement.");
  if (conversationId !== undefined && !validId(conversationId)) return fail(400, "invalid_conversation_id", "conversationId must be a valid nonempty identifier.");
  if (artifactId !== undefined && (!validId(artifactId) || !validId(conversationId))) return fail(400, "invalid_artifact", "A valid artifactId and conversationId are required for refinement.");
  if (selectedMode === "mock" && artifactId !== undefined && !hasMockArtifact(conversationId as string, artifactId as string)) return fail(404, "artifact_not_found", "The simulated artifact is not available in this mock conversation.");
  try {
    const snapshot = selectedMode === "demo" ? await createDemoResponse(prompt.trim(), conversationId as string | undefined) : selectedMode === "mock" ? createMockResponse(prompt.trim(), conversationId as string | undefined, artifactId as string | undefined) : await createLiveResponse(prompt.trim(), conversationId as string | undefined, artifactId as string | undefined);
    return Response.json(snapshot, { status: 202, headers: { "Cache-Control": "no-store" } });
  } catch (error) { return handleError(error); }
}

export async function GET(request: Request): Promise<Response> {
  const selectedMode = mode();
  if (!selectedMode) return fail(503, "missing_configuration", "Set AGENT_MODE to mock, live, or demo.");
  const params = new URL(request.url).searchParams;
  if (params.has("mode") && params.get("mode") !== selectedMode) return fail(409, "mode_mismatch", "This conversation belongs to a different agent mode.");
  const responseId = params.get("responseId");
  if (!validId(responseId)) return fail(400, "invalid_response_id", "responseId must be a valid nonempty identifier.");
  try {
    const snapshot = selectedMode === "demo" ? getDemoResponse(responseId) : selectedMode === "mock" ? retrieveMockResponse(responseId) : await retrieveLiveResponse(responseId);
    if (!snapshot) return fail(404, "response_not_found", "The response was not found.");
    return Response.json(snapshot, { headers: { "Cache-Control": "no-store" } });
  } catch (error) { return handleError(error); }
}
