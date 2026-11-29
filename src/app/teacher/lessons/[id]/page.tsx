"use client";

import Link from "next/link";
import { use, useCallback, useEffect, useState } from "react";
import { GuardrailSliders } from "@/components/GuardrailSliders";
import type { Lesson, LessonStep, StepKind } from "@/lib/types";

const KINDS: StepKind[] = ["explain", "question", "practice", "reflection", "interactive"];

export default function LessonEditor({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [lesson, setLesson] = useState<Lesson | null>(null);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    const res = await fetch(`/api/lessons/${id}`);
    if (res.ok) setLesson(await res.json());
  }, [id]);

  useEffect(() => {
    void load();
  }, [load]);

  // Poll while the plan is being generated.
  useEffect(() => {
    if (lesson?.status !== "generating") return;
    const t = setInterval(load, 3000);
    return () => clearInterval(t);
  }, [lesson?.status, load]);

  if (!lesson) return <main className="container">Loading…</main>;

  const edit = (patch: Partial<Lesson>) => {
    setLesson({ ...lesson, ...patch });
    setDirty(true);
  };
  const editStep = (idx: number, patch: Partial<LessonStep>) =>
    edit({ plan: lesson.plan.map((s, i) => (i === idx ? { ...s, ...patch } : s)) });
  const moveStep = (idx: number, dir: -1 | 1) => {
    const plan = [...lesson.plan];
    const j = idx + dir;
    if (j < 0 || j >= plan.length) return;
    [plan[idx], plan[j]] = [plan[j], plan[idx]];
    edit({ plan });
  };

  async function save(extra: Partial<Lesson> = {}) {
    setSaving(true);
    const res = await fetch(`/api/lessons/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: lesson!.title,
        objective: lesson!.objective,
        plan: lesson!.plan,
        guardrails: lesson!.guardrails,
        ...extra,
      }),
    });
    setSaving(false);
    if (res.ok) {
      setLesson(await res.json());
      setDirty(false);
    }
  }

  async function regenerate() {
    if (!confirm("Regenerate the lesson plan from the material? Your edits to steps will be replaced.")) return;
    const res = await fetch(`/api/lessons/${id}/regenerate`, { method: "POST" });
    if (res.ok) setLesson(await res.json());
    else alert((await res.json()).error ?? "Could not regenerate");
  }

  return (
    <main className="container stack">
      <div className="row">
        <Link href="/teacher">← Lessons</Link>
        <span className="spacer" />
        <Link href={`/teacher/lessons/${id}/feedback`}>Post-lesson feedback →</Link>
      </div>

      <div className="card row">
        <div className="stack" style={{ gap: "0.25rem", flex: 1 }}>
          <h1>{lesson.title}</h1>
          <span className="muted small">
            {lesson.subject} · grade {lesson.gradeLevel} · status <b>{lesson.status}</b>
            {lesson.builtIn && (
              <>
                {" "}· <span className="badge">built-in demo</span> ·{" "}
                <a href={`/api/lessons/${id}/source`} target="_blank" rel="noreferrer">
                  source pack PDF (teacher only)
                </a>
              </>
            )}
          </span>
        </div>
        {lesson.status === "published" && (
          <div className="stack" style={{ gap: 0, alignItems: "end" }}>
            <span className="small muted">Students join with</span>
            <span className="code">{lesson.joinCode}</span>
          </div>
        )}
      </div>

      {lesson.status === "generating" && (
        <div className="card">
          <b>Generating the lesson plan from your material…</b>
          <p className="muted small">This usually takes under a minute. The page updates automatically.</p>
        </div>
      )}
      {lesson.error && lesson.status !== "failed" && lesson.status !== "generating" && (
        <div className="card">
          <p className="error" style={{ margin: 0 }}>
            Regeneration failed: {lesson.error}
          </p>
          <p className="small muted" style={{ marginBlockEnd: 0 }}>Your existing lesson plan was kept unchanged.</p>
        </div>
      )}
      {lesson.status === "failed" && (
        <div className="card stack">
          <p className="error">Generation failed: {lesson.error}</p>
          <div>
            <button onClick={regenerate}>Try again</button>
          </div>
        </div>
      )}

      {lesson.plan.length > 0 && (
        <>
          <section className="card stack">
            <h2>AI guardrails</h2>
            <GuardrailSliders value={lesson.guardrails} onChange={(g) => edit({ guardrails: g })} />
          </section>

          <section className="stack">
            <div className="row">
              <h2>Lesson flow</h2>
              <span className="spacer" />
              {!lesson.builtIn && (
                <button className="secondary" onClick={regenerate}>
                  Regenerate
                </button>
              )}
            </div>
            {lesson.plan.map((step, i) => (
              <div key={step.id} className="step-card">
                <div className="head">
                  <b>Step {i + 1}</b>
                  <select value={step.kind} onChange={(e) => editStep(i, { kind: e.target.value as StepKind })}>
                    {KINDS.map((k) => (
                      <option key={k}>{k}</option>
                    ))}
                  </select>
                  <label className="row small" style={{ flexDirection: "row" }}>
                    slide
                    <input
                      type="number"
                      min={1}
                      style={{ width: 70 }}
                      value={step.slidePage ?? ""}
                      onChange={(e) => editStep(i, { slidePage: e.target.value ? Number(e.target.value) : null })}
                    />
                  </label>
                  <span className="spacer" />
                  <button className="ghost" onClick={() => moveStep(i, -1)} aria-label="Move up">↑</button>
                  <button className="ghost" onClick={() => moveStep(i, 1)} aria-label="Move down">↓</button>
                  <button className="ghost" onClick={() => edit({ plan: lesson.plan.filter((_, j) => j !== i) })}>
                    Remove
                  </button>
                </div>
                <input value={step.title} onChange={(e) => editStep(i, { title: e.target.value })} />
                {step.interactive && (
                  <div className="small muted">
                    Interactive activity: <b>{step.interactive.type === "fraction-mix" ? "Smoothie Station (fraction mix)" : "Evidence Detective Board"}</b>
                  </div>
                )}
                <label>
                  Student instructions
                  <textarea value={step.instructions} onChange={(e) => editStep(i, { instructions: e.target.value })} />
                </label>
                <div className="teacher-only stack" style={{ gap: "0.5rem" }}>
                  <span className="small muted">Teacher & tutor only — never shown to students</span>
                  <label>
                    Expected answer
                    <textarea
                      value={step.expectedAnswer ?? ""}
                      onChange={(e) => editStep(i, { expectedAnswer: e.target.value || null })}
                    />
                  </label>
                  <label>
                    Tutor notes
                    <textarea
                      value={step.tutorNotes ?? ""}
                      onChange={(e) => editStep(i, { tutorNotes: e.target.value || null })}
                    />
                  </label>
                </div>
              </div>
            ))}
          </section>

          <div className="card row" style={{ position: "sticky", bottom: "1rem" }}>
            <span className="muted small">{dirty ? "Unsaved changes" : "All changes saved"}</span>
            <span className="spacer" />
            <button className="secondary" disabled={!dirty || saving} onClick={() => save()}>
              Save
            </button>
            {lesson.status === "draft" && (
              <button disabled={saving} onClick={() => save({ status: "published" })}>
                Publish to class
              </button>
            )}
            {lesson.status === "published" && (
              <button disabled={saving} onClick={() => save({ status: "closed" })}>
                End lesson
              </button>
            )}
            {lesson.status === "closed" && (
              <button disabled={saving} onClick={() => save({ status: "published" })}>
                Reopen
              </button>
            )}
          </div>
        </>
      )}
    </main>
  );
}
