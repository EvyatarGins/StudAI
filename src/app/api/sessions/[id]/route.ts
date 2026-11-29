import { NextResponse } from "next/server";
import { getLesson, getSession, toStudentLesson } from "@/lib/db";

export const runtime = "nodejs";

/** Student-safe view: the session plus the lesson without expected answers / tutor notes. */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession((await params).id);
  if (!session) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const lesson = await getLesson(session.lessonId);
  if (!lesson) return NextResponse.json({ error: "Lesson missing" }, { status: 404 });
  return NextResponse.json({ session, lesson: toStudentLesson(lesson) });
}
