import "server-only";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { anthropic, MODEL } from "./client";
import { InsightsSchema } from "./schemas";
import type { Lesson, LessonInsights, StudentSession } from "../types";

const SYSTEM = `You analyze a completed in-class lesson for the teacher.
You receive the lesson plan (with expected answers), and for each student: their submitted answers and their full chat with the AI tutor.

Produce actionable, specific feedback:
- Where students got stuck and why (misconceptions, not just "struggled").
- AI-literacy: how well students formulated questions to the AI (specific vs. vague, did they explain what they tried,
  did they iterate). Score questionQuality 1–5 per student and justify briefly.
- Flag students who need teacher follow-up.
- Recommendations the teacher can act on next lesson.
Quote students sparingly and only to illustrate a point. Base every claim on the transcripts.`;

function renderSession(lesson: Lesson, s: StudentSession): string {
  const stepIndex = (id: string) => lesson.plan.findIndex((p) => p.id === id) + 1;
  const answers = s.answers.map((a) => `  [step ${stepIndex(a.stepId)}] ${a.text}`).join("\n") || "  (none)";
  const chat =
    s.chat.map((m) => `  [step ${stepIndex(m.stepId)}] ${m.role === "student" ? "STUDENT" : "TUTOR"}: ${m.text}`).join("\n") ||
    "  (no chat)";
  return `<student session_id="${s.id}" name="${s.studentName}" completed="${Boolean(s.completedAt)}">
answers:
${answers}
chat:
${chat}
</student>`;
}

export async function generateInsights(lesson: Lesson, sessions: StudentSession[]): Promise<LessonInsights> {
  const plan = lesson.plan
    .map((p, i) => `step ${i + 1} (id ${p.id}, ${p.kind}): ${p.title}\n  instructions: ${p.instructions}\n  expected: ${p.expectedAnswer ?? "n/a"}`)
    .join("\n");

  const stream = anthropic.messages.stream({
    model: MODEL,
    max_tokens: 32000,
    output_config: { effort: "high", format: zodOutputFormat(InsightsSchema) },
    system: SYSTEM,
    messages: [
      {
        role: "user",
        content: `<lesson title="${lesson.title}" subject="${lesson.subject}" grade="${lesson.gradeLevel}">\n${plan}\n</lesson>\n\n${sessions
          .map((s) => renderSession(lesson, s))
          .join("\n\n")}\n\nUse the step ids above for stepId. Produce the insights.`,
      },
    ],
  });
  const message = await stream.finalMessage();
  if (message.stop_reason === "refusal") throw new Error("The model declined to analyze this lesson.");
  if (message.stop_reason === "max_tokens") throw new Error("Insights were cut off (max_tokens).");

  const text = message.content.flatMap((b) => (b.type === "text" ? [b.text] : [])).join("");
  const parsed = InsightsSchema.parse(JSON.parse(text));
  return { generatedAt: new Date().toISOString(), ...parsed };
}
