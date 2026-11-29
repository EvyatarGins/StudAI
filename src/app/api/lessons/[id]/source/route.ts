import { promises as fs } from "fs";
import path from "path";
import { getLesson } from "@/lib/db";

export const runtime = "nodejs";

/** Teacher-only: the original built-in lesson pack PDF (contains the answer key — never linked from student pages). */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const lesson = await getLesson((await params).id);
  if (!lesson?.builtIn) return new Response("Not found", { status: 404 });
  const file = path.join(process.cwd(), "demo_lessons", path.basename(lesson.builtIn.sourcePdf));
  const bytes = await fs.readFile(file).catch(() => null);
  if (!bytes) return new Response("Source PDF missing", { status: 404 });
  return new Response(new Uint8Array(bytes), {
    headers: { "Content-Type": "application/pdf", "Content-Disposition": "inline" },
  });
}
