import { getDemoImage } from "@/lib/cloudflare/store";

export async function GET(request: Request): Promise<Response> {
  const id = new URL(request.url).searchParams.get("id");
  if (!id || !/^[0-9a-f-]{36}$/i.test(id)) return new Response("Image not found.", { status: 404, headers: { "Cache-Control": "no-store" } });
  const bytes = getDemoImage(id);
  if (!bytes) return new Response("Image not found or expired.", { status: 404, headers: { "Cache-Control": "no-store" } });
  return new Response(new Uint8Array(bytes), { headers: { "Content-Type": "image/jpeg", "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" } });
}
