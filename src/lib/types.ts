// Domain model for the single-lesson MVP. See docs/ARCHITECTURE.md §3.

export type Subject = "english" | "math";

/** 0 = most restrictive, 4 = most permissive. */
export type Level = 0 | 1 | 2 | 3 | 4;

export interface Guardrails {
  /** How much help the tutor gives (Socratic questions → full parallel worked examples). */
  assistanceLevel: Level;
  /** How far students may wander from the current task (strictly on-step → open exploration). */
  inquiryFreedom: Level;
  /** If false (default), the tutor never gives the answer to the student's actual task. */
  revealAnswers: boolean;
}

export type StepKind = "explain" | "question" | "practice" | "reflection" | "interactive";

/** Teacher-visible check of a written answer: flags a known misconception if the answer contains any pattern. */
export interface MisconceptionFlag {
  label: string;
  /** Matched against the answer lowercased with all whitespace removed. */
  anyOf: string[];
}

/** A slide in the student-facing deck (built-in lessons). Trusted, authored HTML. */
export interface Slide {
  title: string;
  html: string;
}

export interface LessonStep {
  id: string;
  kind: StepKind;
  title: string;
  /** Shown to the student. */
  instructions: string;
  /** 1-based slide (built-in deck) or PDF page (uploaded presentation) this step is anchored to. */
  slidePage: number | null;
  /** For kind "interactive": which activity to render and its settings (answer key stripped for students). */
  interactive?: import("./interactive").InteractiveConfig;
  /** Teacher-only: known misconceptions to flag automatically in feedback. */
  flags?: MisconceptionFlag[];
  /** Teacher-only: the answer counts as matching the key if it contains any of these (same normalization as flags). */
  correctIf?: string[];
  /** Teacher/AI-only. Never sent to the student client. */
  expectedAnswer: string | null;
  /** Teacher/AI-only guidance for the tutor on this step (common mistakes, what to probe). */
  tutorNotes: string | null;
  /** Optional per-step override of the lesson guardrails. */
  guardrails?: Partial<Guardrails>;
}

export type LessonStatus = "generating" | "draft" | "published" | "closed" | "failed";

export interface Lesson {
  id: string;
  title: string;
  subject: Subject;
  gradeLevel: number;
  /** Teacher-stated learning goal (optional input to generation). */
  objective: string;
  material: {
    pdfFile: string | null; // filename under data/uploads
    pdfPageCount: number | null;
    text: string | null;
  };
  /** AI-written summary of the material, used as tutor context. */
  materialSummary: string;
  plan: LessonStep[];
  guardrails: Guardrails;
  status: LessonStatus;
  /** Status to return to if a regeneration fails, so an existing lesson isn't left as "failed". */
  previousStatus?: LessonStatus;
  error?: string;
  joinCode: string;
  createdAt: string;
  updatedAt: string;
  insights?: LessonInsights;
  /** Student-facing slide deck (built-in lessons). When present it is shown instead of the PDF. */
  slides?: Slide[];
  /** Built-in demo lesson: seeded from demo_lessons/, teacher-only source PDF. */
  builtIn?: { seedVersion: number; sourcePdf: string };
}

/** Lesson as the student is allowed to see it. */
export interface StudentLesson {
  id: string;
  title: string;
  subject: Subject;
  hasPdf: boolean;
  slides: Slide[] | null;
  plan: Array<Pick<LessonStep, "id" | "kind" | "title" | "instructions" | "slidePage" | "interactive">>;
}

export interface ChatMessage {
  id: string;
  role: "student" | "tutor";
  text: string;
  stepId: string;
  at: string;
}

export interface StepAnswer {
  stepId: string;
  text: string;
  /** Structured result for interactive steps (see lib/interactive.ts). */
  data?: unknown;
  at: string;
}

export interface StudentSession {
  id: string;
  lessonId: string;
  studentName: string;
  currentStepId: string;
  answers: StepAnswer[];
  chat: ChatMessage[];
  startedAt: string;
  completedAt: string | null;
}

export interface StudentInsight {
  sessionId: string;
  studentName: string;
  summary: string;
  stickingPoints: string[];
  /** 1–5: how well the student formulated questions to the AI (AI-literacy signal). */
  questionQuality: number;
  questionQualityNote: string;
  needsFollowUp: boolean;
}

export interface InsightItem {
  stepId: string | null;
  description: string;
  studentCount: number;
}

export interface LessonInsights {
  generatedAt: string;
  howTheyDid: {
    summary: string;
    watchList: Array<{ sessionId: string; studentName: string; reason: string }>;
  };
  majorMistakes: InsightItem[];
  wentWell: InsightItem[];
  suggestions: Array<{ venue: "in_class" | "studai"; suggestion: string; basedOn: string }>;
  students: StudentInsight[];
}

export const DEFAULT_GUARDRAILS: Guardrails = {
  assistanceLevel: 1,
  inquiryFreedom: 1,
  revealAnswers: false,
};
