import { putDemoImage } from "./store";
import type { AgentSnapshot } from "@/types/agent";

export class DemoError extends Error {
  constructor(public status: number, public code: string, message: string) { super(message); }
}

export async function createDemoResponse(prompt: string, conversationId?: string): Promise<AgentSnapshot> {
  const account = process.env.CLOUDFLARE_ACCOUNT_ID?.trim();
  const token = process.env.CLOUDFLARE_API_TOKEN?.trim();
  if (!account || !token) throw new DemoError(503, "missing_configuration", "Cloudflare demo credentials are not configured on the server.");
  let response: Response;
  try {
    response = await fetch(`https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(account)}/ai/run/@cf/black-forest-labs/flux-1-schnell`, {
      method: "POST", headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({ prompt, steps: 4 }), cache: "no-store",
    });
  } catch { throw new DemoError(502, "cloudflare_network_error", "Could not reach Cloudflare Workers AI."); }
  if (!response.ok) throw new DemoError(502, "cloudflare_request_failed", `Cloudflare Workers AI returned an error (${response.status}).`);
  // Bound the response before decoding so a provider response cannot grow the store without limit.
  const reader = response.body?.getReader();
  if (!reader) throw new DemoError(502, "cloudflare_invalid_response", "Cloudflare returned an empty response.");
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > 7 * 1024 * 1024) { await reader.cancel(); throw new Error("Response too large."); }
      chunks.push(value);
    }
    const payload = JSON.parse(Buffer.concat(chunks).toString("utf8")) as { success?: boolean; result?: { image?: unknown } };
    const image = payload.result?.image;
    if (payload.success === false || typeof image !== "string" || !image || !/^[A-Za-z0-9+/]+={0,2}$/.test(image)) throw new Error("Invalid image.");
    const bytes = Buffer.from(image, "base64");
    if (bytes.length < 3 || bytes[0] !== 0xff || bytes[1] !== 0xd8 || bytes[2] !== 0xff) throw new Error("Invalid JPEG.");
    return putDemoImage(bytes, conversationId);
  } catch { throw new DemoError(502, "cloudflare_invalid_response", "Cloudflare returned an invalid or oversized image response."); }
}
