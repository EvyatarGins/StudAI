import { NextResponse } from "next/server";
import { findLessonByJoinCode, saveSession } from "@/lib/db";
import { newId, now } from "@/lib/ids";
import type { StudentSession } from "@/lib/types";

import { ensureDemoLessons } from "@/lib/demoLessons";

export const runtime = "nodejs";

/** Student joins: { joinCode, studentName } → { sessionId } */
export async function POST(req: Request) {
  const { joinCode, studentName } = (await req.json()) as { joinCode?: string; studentName?: string };
  const name = studentName?.trim();
  if (!joinCode || !name) return NextResponse.json({ error: "Join code and name are required" }, { status: 400 });

  await ensureDemoLessons();
  const lesson = await findLessonByJoinCode(joinCode);
  if (!lesson || lesson.status !== "published")
    return NextResponse.json({ error: "No open lesson with that code" }, { status: 404 });

  const session: StudentSession = {
    id: newId(),
    lessonId: lesson.id,
    studentName: name.slice(0, 60),
    currentStepId: lesson.plan[0]?.id ?? "",
    answers: [],
    chat: [],
    startedAt: now(),
    completedAt: null,
  };
  await saveSession(session);
  return NextResponse.json({ sessionId: session.id }, { status: 201 });
}
