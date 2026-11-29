"use client";

import { useState } from "react";
import { summarizeFractionMix, type FractionMixConfig, type FractionMixData } from "@/lib/interactive";

/**
 * "Smoothie Station": fill a container marked in equal ticks with several ingredients.
 * Shows only the fill level, never whether a rule is met: checking the rules is the student's job.
 */
export function FractionMix({
  config,
  initial,
  disabled,
  onSubmit,
}: {
  config: FractionMixConfig;
  initial?: FractionMixData;
  disabled?: boolean;
  onSubmit: (text: string, data: FractionMixData) => Promise<void>;
}) {
  const [amounts, setAmounts] = useState<Record<string, number>>(
    initial?.amounts ?? Object.fromEntries(config.ingredients.map((i) => [i.id, 0])),
  );
  const [proof, setProof] = useState(initial?.proof ?? "");
  const [saved, setSaved] = useState(Boolean(initial));
  const total = config.ingredients.reduce((n, i) => n + (amounts[i.id] ?? 0), 0);

  const change = (id: string, delta: number) => {
    const next = (amounts[id] ?? 0) + delta;
    if (next < 0 || total + delta > config.ticks) return;
    setAmounts({ ...amounts, [id]: next });
    setSaved(false);
  };

  // Segments from the bottom up, coloured by ingredient in order.
  const segments = config.ingredients.flatMap((i) => Array.from({ length: amounts[i.id] ?? 0 }, () => i));

  return (
    <div className="activity">
      <ul className="rules">
        {config.rules.map((r) => (
          <li key={r}>{r}</li>
        ))}
      </ul>

      <div className="mix-layout">
        <div className="pitcher" aria-label={`${config.containerName}: ${total} of ${config.ticks} filled`}>
          {Array.from({ length: config.ticks }, (_, k) => {
            const tick = config.ticks - k; // top to bottom
            const ing = segments[tick - 1];
            return (
              <div key={tick} className="pitcher-tick" style={{ background: ing?.color ?? "transparent" }}>
                <span>
                  {tick}/{config.ticks}
                </span>
              </div>
            );
          })}
        </div>

        <div className="stack" style={{ flex: 1 }}>
          <b>{config.containerName}</b>
          {config.ingredients.map((i) => (
            <div key={i.id} className="row mix-row">
              <span className="swatch" style={{ background: i.color }} />
              <span style={{ width: 90 }}>{i.name}</span>
              <button className="secondary" disabled={disabled || !amounts[i.id]} onClick={() => change(i.id, -1)} aria-label={`Less ${i.name}`}>
                −
              </button>
              <span className="mix-amount">
                {amounts[i.id] ?? 0}/{config.ticks} {config.unit}
              </span>
              <button className="secondary" disabled={disabled || total >= config.ticks} onClick={() => change(i.id, 1)} aria-label={`More ${i.name}`}>
                +
              </button>
            </div>
          ))}
          <div className="small muted">
            Filled: {total}/{config.ticks} ticks
          </div>
        </div>
      </div>

      <label>
        {config.proofPrompt}
        <textarea
          rows={3}
          value={proof}
          disabled={disabled}
          onChange={(e) => {
            setProof(e.target.value);
            setSaved(false);
          }}
        />
      </label>
      <div className="row">
        <span className="spacer" />
        {saved && <span className="small muted">Saved ✓</span>}
        <button
          disabled={disabled || !proof.trim()}
          onClick={async () => {
            const data = { amounts, proof };
            await onSubmit(summarizeFractionMix(config, data), data);
            setSaved(true);
          }}
        >
          Lock pitcher & submit
        </button>
      </div>
    </div>
  );
}
