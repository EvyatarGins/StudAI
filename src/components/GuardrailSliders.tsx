"use client";

import { LEVEL_LABELS } from "@/lib/ai/guardrails";
import type { Guardrails, Level } from "@/lib/types";

export function GuardrailSliders({
  value,
  onChange,
}: {
  value: Guardrails;
  onChange: (g: Guardrails) => void;
}) {
  return (
    <div className="stack">
      <label>
        AI assistance level — <span className="muted">{LEVEL_LABELS.assistance[value.assistanceLevel]}</span>
        <input
          type="range"
          min={0}
          max={4}
          step={1}
          value={value.assistanceLevel}
          onChange={(e) => onChange({ ...value, assistanceLevel: Number(e.target.value) as Level })}
        />
        <span className="small muted">How much help the tutor gives: guiding questions only … full worked examples on parallel problems.</span>
      </label>
      <label>
        Student inquiry freedom — <span className="muted">{LEVEL_LABELS.freedom[value.inquiryFreedom]}</span>
        <input
          type="range"
          min={0}
          max={4}
          step={1}
          value={value.inquiryFreedom}
          onChange={(e) => onChange({ ...value, inquiryFreedom: Number(e.target.value) as Level })}
        />
        <span className="small muted">How far students may explore beyond the current task. Younger classes usually want this low.</span>
      </label>
      <label style={{ flexDirection: "row", alignItems: "center", gap: "0.5rem" }}>
        <input
          type="checkbox"
          checked={value.revealAnswers}
          onChange={(e) => onChange({ ...value, revealAnswers: e.target.checked })}
        />
        Allow the tutor to confirm/reveal answers after a genuine attempt
      </label>
    </div>
  );
}
