import type { AgentRequest } from "@fal-ai/client";

export function buildAgentRequest(prompt: string, conversationId?: string, artifactId?: string): AgentRequest {
  return {
    input: artifactId ? [{ role: "user", content: [{ type: "input_text", text: prompt }, { type: "fal.input_artifact", artifact_id: artifactId }] }] : prompt,
    ...(conversationId ? { conversation: conversationId } : {}),
    fal: { generation_settings_overrides: { reviewBeforeGenerating: true } },
  };
}
