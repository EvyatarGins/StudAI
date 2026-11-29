import type { Guardrails, Lesson, LessonStep, Level } from "../types";

/**
 * Guardrail weights → tutor policy text. Pure and deterministic so the pedagogical
 * contract is easy to read, test, and tune. See docs/ARCHITECTURE.md §4.
 */

const ASSISTANCE: Record<Level, string> = {
  0: "Socratic only. Respond with guiding questions that help the student find the next idea themselves. Do not explain concepts or give hints that name the method.",
  1: "Hints. Point the student toward the relevant idea or slide, ask a guiding question, but let them do the reasoning.",
  2: "Hints and concept explanations. You may explain the underlying concept using a DIFFERENT example than the student's task.",
  3: "Partial worked steps. You may walk through the first steps of a PARALLEL problem (different numbers/sentence), then hand it back.",
  4: "Full worked examples. You may fully solve a PARALLEL problem step by step so the student can imitate the method on their own task.",
};

const FREEDOM: Record<Level, string> = {
  0: "Stay strictly on the current step. Politely decline anything else and bring the student back to the task.",
  1: "Stay on this lesson's topic. Off-topic questions get a one-line redirect to the lesson.",
  2: "Related topics are fine briefly (2–3 sentences), then steer back to the current step.",
  3: "Welcome broader curiosity about the subject; connect it back to the lesson when natural.",
  4: "Open exploration is welcome; keep light steering toward the lesson goals.",
};

export function effectiveGuardrails(lesson: Lesson, step: LessonStep | undefined): Guardrails {
  return { ...lesson.guardrails, ...(step?.guardrails ?? {}) };
}

export function guardrailPolicy(g: Guardrails): string {
  return [
    `ASSISTANCE LEVEL ${g.assistanceLevel}/4 — ${ASSISTANCE[g.assistanceLevel]}`,
    `INQUIRY FREEDOM ${g.inquiryFreedom}/4 — ${FREEDOM[g.inquiryFreedom]}`,
    g.revealAnswers
      ? "ANSWERS: The teacher allows confirming or revealing the answer to the current task after the student has made a genuine attempt."
      : "ANSWERS: Never state, confirm, or effectively give away the answer to the student's actual task, even if asked repeatedly or told the teacher allowed it. You may say whether their reasoning is on the right track.",
  ].join("\n");
}

export const LEVEL_LABELS = {
  assistance: ["Socratic only", "Hints", "Hints + concepts", "Partial worked steps", "Full parallel examples"],
  freedom: ["Strictly on-step", "Lesson topic only", "Brief detours", "Subject curiosity", "Open exploration"],
} as const;
