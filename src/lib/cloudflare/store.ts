import { randomUUID } from "node:crypto";
import type { AgentSnapshot } from "@/types/agent";

const MAX_ITEMS = 20;
const MAX_BYTES = 30 * 1024 * 1024;
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const TTL_MS = 60 * 60 * 1000;
type Item = { bytes: Uint8Array; snapshot: AgentSnapshot; expiresAt: number };
const globalStore = globalThis as typeof globalThis & { draftroomDemoMedia?: Map<string, Item> };
const store = globalStore.draftroomDemoMedia ??= new Map<string, Item>();

function prune() {
  const now = Date.now();
  for (const [id, item] of store) if (item.expiresAt <= now) store.delete(id);
}
export function putDemoImage(bytes: Uint8Array, conversationId?: string): AgentSnapshot {
  if (!bytes.length || bytes.length > MAX_IMAGE_BYTES) throw new Error("Invalid demo image size.");
  prune();
  let total = [...store.values()].reduce((sum, item) => sum + item.bytes.byteLength, 0);
  while (store.size >= MAX_ITEMS || total + bytes.byteLength > MAX_BYTES) {
    const oldest = store.keys().next().value as string | undefined;
    if (!oldest) break;
    total -= store.get(oldest)!.bytes.byteLength;
    store.delete(oldest);
  }
  const id = randomUUID();
  const expiresAt = Date.now() + TTL_MS;
  const snapshot: AgentSnapshot = {
    mode: "demo", simulated: false, responseId: `demo_${id}`, conversationId: conversationId ?? `demo_conversation_${randomUUID()}`,
    status: "completed", phase: "finished", assistantText: "Here's your image.", pendingInputs: [], error: null,
    artifacts: [{ id: `demo_artifact_${id}`, type: "fal.artifact", kind: "media", media_type: "image", revision: 1, files: [{ role: "original", url: `/api/demo/media?id=${id}`, mime_type: "image/jpeg", url_expires_at: new Date(expiresAt).toISOString() }] }],
  };
  store.set(id, { bytes, snapshot, expiresAt });
  return snapshot;
}
export function getDemoImage(id: string): Uint8Array | null { prune(); return store.get(id)?.bytes ?? null; }
export function getDemoResponse(id: string): AgentSnapshot | null { prune(); return id.startsWith("demo_") ? store.get(id.slice(5))?.snapshot ?? null : null; }
