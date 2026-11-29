"use client";

import { useState } from "react";
import { summarizeEvidenceBoard, type EvidenceBoardConfig, type EvidenceBoardData } from "@/lib/interactive";

/** "Textual Evidence Detective Board": sort passage excerpts into claim slots plus one red-herring bin. */
export function EvidenceBoard({
  config,
  initial,
  disabled,
  onSubmit,
}: {
  config: EvidenceBoardConfig;
  initial?: EvidenceBoardData;
  disabled?: boolean;
  onSubmit: (text: string, data: EvidenceBoardData) => Promise<void>;
}) {
  const [assignments, setAssignments] = useState<Record<string, string>>(initial?.assignments ?? {});
  const [note, setNote] = useState(initial?.note ?? "");
  const [saved, setSaved] = useState(Boolean(initial));
  const allAssigned = config.excerpts.every((e) => assignments[e.id]);

  return (
    <div className="activity">
      <div className="claims">
        {config.slots.map((s) => {
          const placed = config.excerpts.filter((e) => assignments[e.id] === s.id);
          return (
            <div key={s.id} className={`claim ${s.id === "RH" ? "red-herring" : ""}`}>
              <b>{s.label}</b>
              <div className="small">{s.description}</div>
              {placed.map((e) => (
                <div key={e.id} className="placed small">
                  “{e.text}”
                </div>
              ))}
            </div>
          );
        })}
      </div>

      <div className="stack">
        <b>Excerpts from the passage</b>
        {config.excerpts.map((e) => (
          <div key={e.id} className="excerpt">
            <span>“{e.text}”</span>
            <select
              value={assignments[e.id] ?? ""}
              disabled={disabled}
              onChange={(ev) => {
                setAssignments({ ...assignments, [e.id]: ev.target.value });
                setSaved(false);
              }}
            >
              <option value="">Assign to…</option>
              {config.slots.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </select>
          </div>
        ))}
      </div>

      <label>
        {config.notePrompt}
        <textarea
          rows={3}
          value={note}
          disabled={disabled}
          onChange={(e) => {
            setNote(e.target.value);
            setSaved(false);
          }}
        />
      </label>
      <div className="row">
        <span className="spacer" />
        {saved && <span className="small muted">Saved ✓</span>}
        <button
          disabled={disabled || !allAssigned || !note.trim()}
          onClick={async () => {
            const data = { assignments, note };
            await onSubmit(summarizeEvidenceBoard(config, data), data);
            setSaved(true);
          }}
        >
          Submit board
        </button>
      </div>
    </div>
  );
}
