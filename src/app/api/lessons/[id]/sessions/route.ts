import { NextResponse } from "next/server";
import { clearLessonResponses, getLesson } from "@/lib/db";

export const runtime = "nodejs";

/** Teacher: deletes all student answers and chats for a built-in demo lesson. Refused for real lessons. */
export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const lesson = await getLesson(id);
  if (!lesson) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (!lesson.builtIn) return NextResponse.json({ error: "Only built-in demo lessons can be cleared" }, { status: 403 });
  const deleted = await clearLessonResponses(id);
  return NextResponse.json({ deleted });
}
