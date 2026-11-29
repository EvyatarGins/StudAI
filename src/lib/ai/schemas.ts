import { z } from "zod";

export const GeneratedPlanSchema = z.object({
  materialSummary: z
    .string()
    .describe("Concise summary of the material's content, key concepts and examples, for the tutor's reference."),
  steps: z
    .array(
      z.object({
        kind: z.enum(["explain", "question", "practice", "reflection"]),
        title: z.string(),
        instructions: z.string().describe("What the student sees and must do on this step. Written to the student."),
        slidePage: z.number().int().nullable().describe("1-based PDF page this step is anchored to, or null."),
        expectedAnswer: z.string().nullable().describe("Model answer for question/practice steps; null otherwise."),
        tutorNotes: z.string().nullable().describe("Common misconceptions and what the tutor should probe."),
      }),
    )
    .describe("Ordered lesson flow for one in-class lesson, typically 5-10 steps."),
});
export type GeneratedPlan = z.infer<typeof GeneratedPlanSchema>;

export const InsightsSchema = z.object({
  classSummary: z.string(),
  commonStickingPoints: z.array(
    z.object({
      stepId: z.string().nullable(),
      description: z.string(),
      studentCount: z.number().int(),
    }),
  ),
  aiLiteracyObservations: z
    .string()
    .describe("How well the class formulated questions to the AI tutor, with concrete patterns observed."),
  recommendations: z.array(z.string()).describe("Concrete actions for the teacher's next lesson."),
  students: z.array(
    z.object({
      sessionId: z.string(),
      studentName: z.string(),
      summary: z.string(),
      stickingPoints: z.array(z.string()),
      questionQuality: z.number().int().describe("1-5"),
      questionQualityNote: z.string(),
      needsFollowUp: z.boolean(),
    }),
  ),
});
