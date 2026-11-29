import { NextResponse } from "next/server";
import { getLesson, getSession, updateSession } from "@/lib/db";
import { newId, now } from "@/lib/ids";
import { streamTutorReply } from "@/lib/ai/tutor";

export const runtime = "nodejs";
export const maxDuration = 120;

/**
 * { text, stepId } → streams the tutor reply as text/plain.
 * Free text only by design (no pre-canned prompts). Both turns are persisted and tagged with the
 * step: this log is the data the teacher feedback is built on.
 */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { text, stepId } = (await req.json()) as { text?: string; stepId?: string };
  const message = text?.trim();
  if (!message) return NextResponse.json({ error: "Empty message" }, { status: 400 });

  const existing = await getSession(id);
  if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const lesson = await getLesson(existing.lessonId);
  if (!lesson) return NextResponse.json({ error: "Lesson missing" }, { status: 404 });
  if (lesson.status !== "published") return NextResponse.json({ error: "Lesson is closed" }, { status: 403 });

  const step = stepId && lesson.plan.some((s) => s.id === stepId) ? stepId : existing.currentStepId;
  const session = await updateSession(id, (s) => {
    s.currentStepId = step;
    s.chat.push({ id: newId(), role: "student", text: message.slice(0, 4000), stepId: step, at: now() });
  });
  if (!session) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const encoder = new TextEncoder();
  const body = new ReadableStream<Uint8Array>({
    async start(controller) {
      let reply = "";
      try {
        for await (const chunk of streamTutorReply(lesson, session)) {
          reply += chunk;
          controller.enqueue(encoder.encode(chunk));
        }
      } catch (err) {
        console.error("tutor failed", err);
        controller.enqueue(encoder.encode("\n\n(Sorry, I couldn't answer just now. Try again in a moment.)"));
      } finally {
        if (reply) {
          await updateSession(id, (s) => {
            s.chat.push({ id: newId(), role: "tutor", text: reply, stepId: step, at: now() });
          });
        }
        controller.close();
      }
    },
  });

  return new Response(body, {
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" },
  });
}
