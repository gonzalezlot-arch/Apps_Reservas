import { db } from "@/lib/db";
import { COMMIT, VERSION } from "@/lib/version";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await db.$queryRaw`SELECT 1`;
    return Response.json({ ok: true, version: VERSION, commit: COMMIT });
  } catch {
    return Response.json({ ok: false }, { status: 503 });
  }
}
