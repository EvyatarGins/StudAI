import { NextResponse } from "next/server";
import { updateSession } from "@/lib/db";
import { now } from "@/lib/ids";

export const runtime = "nodejs";

export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await updateSession((await params).id, (s) => {
    s.completedAt ??= now();
  });
  return session ? NextResponse.json(session) : NextResponse.json({ error: "Not found" }, { status: 404 });
}
