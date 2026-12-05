import "server-only";
import { z } from "zod";
import { geminiJson, INSIGHTS_MODEL } from "./gemini";
import { InsightsSchema } from "./schemas";
import type { Lesson, LessonInsights, StudentSession } from "../types";

const SYSTEM = `You analyze a completed in-class lesson for the teacher.
You receive the lesson plan (with expected answers), and for each student: their submitted answers and their full chat with the AI tutor.

Write the report in exactly three parts:
1. howTheyDid: how the students did overall, and a watchList of the specific students the teacher should look at, with the reason for each.
2. majorMistakes (the most common and most important errors, with the step and how many students made them) and wentWell (what students did well, same format).
3. suggestions: concrete next steps, each tagged venue "in_class" (something the teacher does in the room) or "studai" (a change to the StudAI lesson or tutor), with basedOn naming the mistake or success it comes from.

Also fill students (one row per student): a short summary, sticking points, questionQuality 1-5 for how well they formulated questions to the AI (specific vs. vague, explained what they tried, iterated), and needsFollowUp.
Base every claim on the answers and transcripts. Be specific and brief; quote students only to illustrate a point.

Respond with ONLY a JSON object that matches this JSON Schema (no prose, no markdown):
`;

const OUTPUT_SCHEMA = JSON.stringify(z.toJSONSchema(InsightsSchema), null, 2);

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

  const text = await geminiJson({
    model: INSIGHTS_MODEL,
    system: `${SYSTEM}${OUTPUT_SCHEMA}`,
    maxOutputTokens: 16000,
    user: `<lesson title="${lesson.title}" subject="${lesson.subject}" grade="${lesson.gradeLevel}">\n${plan}\n</lesson>\n\n${sessions
      .map((s) => renderSession(lesson, s))
      .join("\n\n")}\n\nUse the step ids above for stepId and the session_id attributes for sessionId. Produce the insights.`,
  });

  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    throw new Error("The model returned malformed JSON. Try again.");
  }
  const parsed = InsightsSchema.parse(json);
  return { generatedAt: new Date().toISOString(), ...parsed };
}
