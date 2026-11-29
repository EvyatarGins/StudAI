// Interactive lesson activities. Pure logic shared by the student widgets and the teacher feedback view.
import type { MisconceptionFlag } from "./types";

// ---------- Configs ----------

export interface Ingredient {
  id: string;
  name: string;
  color: string;
}

export interface FractionMixConfig {
  type: "fraction-mix";
  /** Number of equal ticks in the container (e.g. 8 → eighths). */
  ticks: number;
  unit: string; // e.g. "liter"
  containerName: string; // e.g. "1-Liter Measuring Pitcher"
  ingredients: Ingredient[];
  /** Shown to the student as the rules to satisfy. */
  rules: string[];
  /** Teacher-only checks, in ticks. Stripped for students. */
  checks?: Array<{ rule: string; ingredientId: string | "total"; min: number; max: number }>;
  proofPrompt: string;
}

export interface EvidenceBoardConfig {
  type: "evidence-board";
  slots: Array<{ id: string; label: string; description: string }>;
  excerpts: Array<{ id: string; text: string }>;
  notePrompt: string;
  /** Teacher-only: excerptId → slotId. Stripped for students. */
  key?: Record<string, string>;
}

export type InteractiveConfig = FractionMixConfig | EvidenceBoardConfig;

export interface FractionMixData {
  amounts: Record<string, number>;
  proof: string;
}

export interface EvidenceBoardData {
  assignments: Record<string, string>; // excerptId → slotId
  note: string;
}

/** Removes answer keys before the config is sent to a student. */
export function toStudentInteractive(c: InteractiveConfig): InteractiveConfig {
  if (c.type === "fraction-mix") {
    const { checks: _checks, ...rest } = c;
    return rest;
  }
  const { key: _key, ...rest } = c;
  return rest;
}

// ---------- Readable summaries (stored as the answer text; read by the tutor, insights and teacher) ----------

export function summarizeFractionMix(c: FractionMixConfig, d: FractionMixData): string {
  const parts = c.ingredients.map((i) => `${i.name} ${d.amounts[i.id] ?? 0}/${c.ticks}`);
  const total = c.ingredients.reduce((n, i) => n + (d.amounts[i.id] ?? 0), 0);
  return `${parts.join(", ")} (total ${total}/${c.ticks}). Proof: ${d.proof.trim() || "(none)"}`;
}

export function summarizeEvidenceBoard(c: EvidenceBoardConfig, d: EvidenceBoardData): string {
  const lines = c.excerpts.map((e) => {
    const slot = c.slots.find((s) => s.id === d.assignments[e.id]);
    return `"${e.text}" → ${slot?.label ?? "(unassigned)"}`;
  });
  return `${lines.join("\n")}\nJustification: ${d.note.trim() || "(none)"}`;
}

// ---------- Teacher-side evaluation ----------

export interface CheckResult {
  label: string;
  ok: boolean;
}

export function evaluateInteractive(c: InteractiveConfig, data: unknown): CheckResult[] {
  if (!data || typeof data !== "object") return [];
  if (c.type === "fraction-mix") {
    const d = data as FractionMixData;
    const total = c.ingredients.reduce((n, i) => n + (d.amounts?.[i.id] ?? 0), 0);
    return (c.checks ?? []).map((ch) => {
      const v = ch.ingredientId === "total" ? total : (d.amounts?.[ch.ingredientId] ?? 0);
      return { label: ch.rule, ok: v >= ch.min && v <= ch.max };
    });
  }
  const d = data as EvidenceBoardData;
  return c.excerpts.map((e) => {
    const expected = c.slots.find((s) => s.id === c.key?.[e.id]);
    const ok = Boolean(c.key) && d.assignments?.[e.id] === c.key?.[e.id];
    return { label: `${expected?.label ?? "?"}: "${e.text.slice(0, 60)}${e.text.length > 60 ? "…" : ""}"`, ok };
  });
}

// ---------- Written-answer checks ----------

export const normalizeAnswer = (s: string) => s.toLowerCase().replace(/\s+/g, "");

export function matchFlags(answer: string, flags: MisconceptionFlag[] | undefined): string[] {
  const a = normalizeAnswer(answer);
  return (flags ?? []).filter((f) => f.anyOf.some((p) => a.includes(normalizeAnswer(p)))).map((f) => f.label);
}

export function matchesKey(answer: string, correctIf: string[] | undefined): boolean | null {
  if (!correctIf?.length) return null;
  const a = normalizeAnswer(answer);
  return correctIf.some((p) => a.includes(normalizeAnswer(p)));
}
