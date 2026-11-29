import { NextResponse } from "next/server";
import { getLesson, updateLesson } from "@/lib/db";
import type { Guardrails, LessonStatus, LessonStep } from "@/lib/types";

import { ensureDemoLessons } from "@/lib/demoLessons";

export const runtime = "nodejs";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_req: Request, { params }: Ctx) {
  await ensureDemoLessons();
  const lesson = await getLesson((await params).id);
  return lesson ? NextResponse.json(lesson) : NextResponse.json({ error: "Not found" }, { status: 404 });
}

/** Teacher edits: plan, guardrails, status, title/objective. */
export async function PATCH(req: Request, { params }: Ctx) {
  const body = (await req.json()) as {
    title?: string;
    objective?: string;
    plan?: LessonStep[];
    guardrails?: Guardrails;
    status?: LessonStatus;
  };
  const lesson = await updateLesson((await params).id, (l) => {
    if (body.title !== undefined) l.title = body.title;
    if (body.objective !== undefined) l.objective = body.objective;
    if (body.plan !== undefined) l.plan = body.plan;
    if (body.guardrails !== undefined) l.guardrails = body.guardrails;
    if (body.status && ["draft", "published", "closed"].includes(body.status)) {
      l.status = body.status;
      l.error = undefined; // teacher acted on the lesson; drop any stale generation error
    }
  });
  return lesson ? NextResponse.json(lesson) : NextResponse.json({ error: "Not found" }, { status: 404 });
}
