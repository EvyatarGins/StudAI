import { NextResponse } from "next/server";
import { getLesson, listSessionsForLesson, updateLesson } from "@/lib/db";
import { generateInsights } from "@/lib/ai/insights";

export const runtime = "nodejs";
export const maxDuration = 300;

export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const lesson = await getLesson(id);
  if (!lesson) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const sessions = await listSessionsForLesson(id);
  if (sessions.length === 0) return NextResponse.json({ error: "No student sessions yet" }, { status: 400 });

  try {
    const insights = await generateInsights(lesson, sessions);
    await updateLesson(id, (l) => {
      l.insights = insights;
    });
    return NextResponse.json(insights);
  } catch (err) {
    console.error("insights failed", err);
    return NextResponse.json({ error: (err as Error).message }, { status: 502 });
  }
}
