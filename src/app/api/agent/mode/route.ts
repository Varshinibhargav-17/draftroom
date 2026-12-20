import { connection } from "next/server";

export async function GET() {
  await connection();

  const mode = process.env.AGENT_MODE;

  if (mode !== "mock" && mode !== "live") {
    return Response.json(
      {
        error: {
          code: "missing_configuration",
          message: "Set AGENT_MODE to mock or live.",
        },
      },
      {
        status: 503,
        headers: { "Cache-Control": "no-store" },
      },
    );
  }

  return Response.json(
    { mode },
    {
      headers: { "Cache-Control": "no-store" },
    },
  );
}