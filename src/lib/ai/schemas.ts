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
  /** 1. How the students did, and which students to look at specifically. */
  howTheyDid: z.object({
    summary: z.string().describe("2-4 sentences: how the class did overall, with the numbers that matter."),
    watchList: z
      .array(
        z.object({
          sessionId: z.string(),
          studentName: z.string(),
          reason: z.string().describe("Why this student needs a specific look (concrete, one sentence)."),
        }),
      )
      .describe("Students to look at specifically (struggling, over-reliant on the AI, or unusually strong). Can be empty."),
  }),
  /** 2. Major mistakes, and what the class did well. */
  majorMistakes: z.array(
    z.object({
      stepId: z.string().nullable(),
      description: z.string().describe("The misconception or error, concretely."),
      studentCount: z.number().int(),
    }),
  ),
  wentWell: z.array(
    z.object({
      stepId: z.string().nullable(),
      description: z.string().describe("What students did well, concretely."),
      studentCount: z.number().int(),
    }),
  ),
  /** 3. Suggestions for the next lessons. */
  suggestions: z.array(
    z.object({
      venue: z
        .enum(["in_class", "studai"])
        .describe("in_class = something the teacher does in the room; studai = a change to the StudAI lesson or tutor."),
      suggestion: z.string(),
      basedOn: z.string().describe("Which mistake or success this comes from."),
    }),
  ),
  /** Per-student rows for the table. */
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
