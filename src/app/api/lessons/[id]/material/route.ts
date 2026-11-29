import { promises as fs } from "fs";
import path from "path";
import { getLesson, UPLOAD_DIR } from "@/lib/db";

export const runtime = "nodejs";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const lesson = await getLesson((await params).id);
  if (!lesson?.material.pdfFile) return new Response("Not found", { status: 404 });
  const bytes = await fs.readFile(path.join(UPLOAD_DIR, path.basename(lesson.material.pdfFile)));
  return new Response(new Uint8Array(bytes), {
    headers: { "Content-Type": "application/pdf", "Content-Disposition": "inline" },
  });
}
