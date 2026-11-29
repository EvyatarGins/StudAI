import { NextResponse } from "next/server";
import { getLesson, getSession, updateSession } from "@/lib/db";
import { now } from "@/lib/ids";

export const runtime = "nodejs";

/** { stepId, answer?, goToStepId? } — saves an answer and/or moves the student to another step. */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const body = (await req.json()) as { stepId: string; answer?: string; data?: unknown; goToStepId?: string };
  const existing = await getSession(id);
  if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const lesson = await getLesson(existing.lessonId);
  const validStep = (sid?: string) => Boolean(sid && lesson?.plan.some((s) => s.id === sid));
  if (!validStep(body.stepId)) return NextResponse.json({ error: "Unknown step" }, { status: 400 });

  const session = await updateSession(id, (s) => {
    const text = body.answer?.trim();
    if (text) {
      s.answers = s.answers.filter((a) => a.stepId !== body.stepId);
      s.answers.push({ stepId: body.stepId, text: text.slice(0, 5000), data: body.data, at: now() });
    }
    if (body.goToStepId && validStep(body.goToStepId)) s.currentStepId = body.goToStepId;
  });
  return NextResponse.json(session);
}
