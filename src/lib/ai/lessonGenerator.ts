import "server-only";
import type Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { anthropic, MODEL } from "./client";
import { GeneratedPlanSchema, type GeneratedPlan } from "./schemas";
import type { Subject } from "../types";

const SYSTEM = `You are an expert instructional designer helping a school teacher.
You turn the teacher's presentation or source material into a structured, single in-class lesson flow
that a student works through on a tablet/laptop, with an AI tutor chat available on the side.

Design principles:
- Keep the presentation as the visual anchor: anchor each step to the most relevant slide page.
- Mix step kinds: short "explain" steps that point at slides, then "question"/"practice" steps that
  require the student to produce an answer, and end with a "reflection" step.
- Instructions are addressed to the student, age-appropriate for the grade, and self-contained.
- Students are encouraged to ask the AI tutor in their own words; never write pre-made questions for them to send.
- For question/practice steps, give a precise expectedAnswer and tutorNotes listing likely misconceptions.`;

export interface GenerateInput {
  title: string;
  subject: Subject;
  gradeLevel: number;
  objective: string;
  pdfBase64: string | null;
  text: string | null;
}

export async function generateLessonPlan(input: GenerateInput): Promise<GeneratedPlan> {
  const content: Anthropic.ContentBlockParam[] = [];
  if (input.pdfBase64) {
    content.push({
      type: "document",
      source: { type: "base64", media_type: "application/pdf", data: input.pdfBase64 },
      title: "Teacher presentation",
    });
  }
  if (input.text) {
    content.push({ type: "text", text: `<source_material>\n${input.text}\n</source_material>` });
  }
  content.push({
    type: "text",
    text: [
      `Lesson title: ${input.title}`,
      `Subject: ${input.subject}`,
      `Grade level: ${input.gradeLevel}`,
      input.objective ? `Teacher's learning objective: ${input.objective}` : "",
      input.pdfBase64
        ? "Slide pages refer to the 1-based page numbers of the attached PDF."
        : "There is no PDF, so set slidePage to null.",
      "Generate the lesson plan.",
    ]
      .filter(Boolean)
      .join("\n"),
  });

  const stream = anthropic.messages.stream({
    model: MODEL,
    max_tokens: 32000,
    output_config: { effort: "high", format: zodOutputFormat(GeneratedPlanSchema) },
    system: SYSTEM,
    messages: [{ role: "user", content }],
  });
  const message = await stream.finalMessage();

  if (message.stop_reason === "refusal") throw new Error("The model declined to generate this lesson.");
  if (message.stop_reason === "max_tokens") throw new Error("Lesson plan was cut off (max_tokens).");

  const text = message.content.flatMap((b) => (b.type === "text" ? [b.text] : [])).join("");
  return GeneratedPlanSchema.parse(JSON.parse(text));
}
