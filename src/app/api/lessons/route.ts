import { NextResponse } from "next/server";
import { promises as fs } from "fs";
import path from "path";
import { listLessons, saveLesson, UPLOAD_DIR } from "@/lib/db";
import { newId, newJoinCode, now } from "@/lib/ids";
import { DEFAULT_GUARDRAILS, type Lesson, type Subject } from "@/lib/types";
import { runGeneration } from "@/lib/lessonService";

import { ensureDemoLessons } from "@/lib/demoLessons";

export const runtime = "nodejs";

export async function GET() {
  await ensureDemoLessons();
  return NextResponse.json(await listLessons());
}

/** multipart/form-data: title, subject, gradeLevel, objective, text?, file? (PDF) */
export async function POST(req: Request) {
  const form = await req.formData();
  const title = String(form.get("title") ?? "").trim();
  const subject = String(form.get("subject") ?? "math") as Subject;
  const gradeLevel = Number(form.get("gradeLevel") ?? 6);
  const objective = String(form.get("objective") ?? "").trim();
  const text = String(form.get("text") ?? "").trim() || null;
  const file = form.get("file");

  if (!title) return NextResponse.json({ error: "Title is required" }, { status: 400 });
  if (subject !== "math" && subject !== "english")
    return NextResponse.json({ error: "Subject must be math or english" }, { status: 400 });

  const id = newId();
  let pdfFile: string | null = null;
  let pdfPageCount: number | null = null;

  if (file instanceof File && file.size > 0) {
    if (file.type !== "application/pdf")
      return NextResponse.json({ error: "Upload a PDF (export your slides as PDF)" }, { status: 400 });
    const bytes = Buffer.from(await file.arrayBuffer());
    await fs.mkdir(UPLOAD_DIR, { recursive: true });
    pdfFile = `${id}.pdf`;
    await fs.writeFile(path.join(UPLOAD_DIR, pdfFile), bytes);
    pdfPageCount = (bytes.toString("latin1").match(/\/Type\s*\/Page(?!s)/g) ?? []).length || null;
  }
  if (!pdfFile && !text)
    return NextResponse.json({ error: "Upload a presentation PDF or paste source text" }, { status: 400 });

  const lesson: Lesson = {
    id,
    title,
    subject,
    gradeLevel: Number.isFinite(gradeLevel) ? gradeLevel : 6,
    objective,
    material: { pdfFile, pdfPageCount, text },
    materialSummary: "",
    plan: [],
    guardrails: { ...DEFAULT_GUARDRAILS },
    status: "generating",
    joinCode: newJoinCode(),
    createdAt: now(),
    updatedAt: now(),
  };
  await saveLesson(lesson);

  // Generation takes a while; run it in the background and let the teacher UI poll.
  void runGeneration(id);

  return NextResponse.json(lesson, { status: 201 });
}
