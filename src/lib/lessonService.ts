import "server-only";
import { promises as fs } from "fs";
import path from "path";
import { getLesson, updateLesson, UPLOAD_DIR } from "./db";
import { generateLessonPlan } from "./ai/lessonGenerator";
import { newId } from "./ids";

/** Runs AI lesson-plan generation for a lesson and stores the result (status → draft or failed). */
export async function runGeneration(lessonId: string): Promise<void> {
  const lesson = await getLesson(lessonId);
  if (!lesson) return;
  try {
    const pdfBase64 = lesson.material.pdfFile
      ? (await fs.readFile(path.join(UPLOAD_DIR, lesson.material.pdfFile))).toString("base64")
      : null;

    const plan = await generateLessonPlan({
      title: lesson.title,
      subject: lesson.subject,
      gradeLevel: lesson.gradeLevel,
      objective: lesson.objective,
      pdfBase64,
      text: lesson.material.text,
    });

    await updateLesson(lessonId, (l) => {
      l.materialSummary = plan.materialSummary;
      l.plan = plan.steps.map((s) => ({ id: newId(), ...s }));
      l.status = "draft";
      l.previousStatus = undefined;
      l.error = undefined;
    });
  } catch (err) {
    console.error("lesson generation failed", err);
    await updateLesson(lessonId, (l) => {
      // A regeneration that fails keeps the existing plan and its previous status (e.g. still live).
      l.status = l.previousStatus ?? (l.plan.length > 0 ? "draft" : "failed");
      l.previousStatus = undefined;
      l.error = (err as Error).message;
    });
  }
}
