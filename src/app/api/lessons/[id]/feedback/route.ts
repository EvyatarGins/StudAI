import { NextResponse } from "next/server";
import { getLesson, listSessionsForLesson } from "@/lib/db";

import { ensureDemoLessons } from "@/lib/demoLessons";

export const runtime = "nodejs";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  await ensureDemoLessons();
  const { id } = await params;
  const lesson = await getLesson(id);
  if (!lesson) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ lesson, sessions: await listSessionsForLesson(id) });
}
