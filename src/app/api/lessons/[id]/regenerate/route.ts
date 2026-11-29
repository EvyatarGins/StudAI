import { NextResponse } from "next/server";
import { getLesson, updateLesson } from "@/lib/db";
import { runGeneration } from "@/lib/lessonService";

export const runtime = "nodejs";

export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const current = await getLesson(id);
  if (!current) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (current.builtIn)
    return NextResponse.json({ error: "Built-in lessons have no uploaded material to regenerate from" }, { status: 400 });
  if (current.status === "generating") return NextResponse.json(current);

  const lesson = await updateLesson(id, (l) => {
    l.previousStatus = l.plan.length > 0 && l.status !== "failed" ? l.status : undefined;
    l.status = "generating";
    l.error = undefined;
  });
  if (!lesson) return NextResponse.json({ error: "Not found" }, { status: 404 });
  void runGeneration(id);
  return NextResponse.json(lesson);
}
