"use client";

import Link from "next/link";
import { use, useCallback, useEffect, useState } from "react";
import type { Lesson, StepAnswer, StudentSession } from "@/lib/types";
import { evaluateInteractive, matchesKey, matchFlags } from "@/lib/interactive";

export default function FeedbackPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [data, setData] = useState<{ lesson: Lesson; sessions: StudentSession[] } | null>(null);
  const [openSession, setOpenSession] = useState<string | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const res = await fetch(`/api/lessons/${id}/feedback`);
    if (res.ok) setData(await res.json());
  }, [id]);

  useEffect(() => {
    void load();
    const t = setInterval(load, 10000); // light live refresh during class
    return () => clearInterval(t);
  }, [load]);

  if (!data) return <main className="container">Loading…</main>;
  const { lesson, sessions } = data;
  const insights = lesson.insights;
  const stepNo = (sid: string | null) => (sid ? lesson.plan.findIndex((s) => s.id === sid) + 1 : null);

  /** Deterministic checks that work without the AI: answer-key match, known misconceptions, activity rules. */
  const autoCheck = (a: StepAnswer | undefined) => {
    const step = lesson.plan.find((s) => s.id === a?.stepId);
    if (!a || !step) return { key: null as boolean | null, flags: [] as string[], checks: [] as { label: string; ok: boolean }[] };
    const checks = step.interactive ? evaluateInteractive(step.interactive, a.data) : [];
    return {
      key: step.interactive ? (checks.length ? checks.every((c) => c.ok) : null) : matchesKey(a.text, step.correctIf),
      flags: matchFlags(a.text, step.flags),
      checks,
    };
  };
  const studentFlags = (s: StudentSession) => s.answers.flatMap((a) => autoCheck(a).flags);
  const studentScore = (s: StudentSession) => {
    const graded = s.answers.map((a) => autoCheck(a).key).filter((k): k is boolean => k !== null);
    return graded.length ? `${graded.filter(Boolean).length}/${graded.length}` : "—";
  };

  async function analyze() {
    setAnalyzing(true);
    setError(null);
    const res = await fetch(`/api/lessons/${id}/insights`, { method: "POST" });
    setAnalyzing(false);
    if (!res.ok) setError((await res.json()).error ?? "Analysis failed");
    await load();
  }

  return (
    <main className="container stack">
      <div className="row">
        <Link href={`/teacher/lessons/${id}`}>← {lesson.title}</Link>
      </div>
      <div className="row">
        <h1>Post-lesson feedback</h1>
        <span className="spacer" />
        <button onClick={analyze} disabled={analyzing || sessions.length === 0}>
          {analyzing ? "Analyzing…" : insights ? "Re-analyze" : "Generate learning insights"}
        </button>
      </div>
      {error && <p className="error">{error}</p>}

      {insights && (
        <section className="card stack">
          <h2>Learning insights</h2>
          <p>{insights.classSummary}</p>
          <div className="grid2">
            <div>
              <h3>Common sticking points</h3>
              <ul>
                {insights.commonStickingPoints.map((p, i) => (
                  <li key={i}>
                    {stepNo(p.stepId) ? <b>Step {stepNo(p.stepId)}: </b> : null}
                    {p.description} <span className="muted small">({p.studentCount} students)</span>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h3>Recommendations</h3>
              <ul>
                {insights.recommendations.map((r, i) => (
                  <li key={i}>{r}</li>
                ))}
              </ul>
            </div>
          </div>
          <div>
            <h3>AI-communication skills</h3>
            <p>{insights.aiLiteracyObservations}</p>
          </div>
          <p className="small muted">Generated {new Date(insights.generatedAt).toLocaleString()}</p>
        </section>
      )}

      <section className="card stack">
        <h2>Students ({sessions.length})</h2>
        {sessions.length === 0 && <p className="muted">No students have joined yet.</p>}
        <table>
          <thead>
            <tr>
              <th>Student</th>
              <th>Progress</th>
              <th>Matches key</th>
              <th>Flags</th>
              <th>Questions to AI</th>
              <th>Question quality</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {sessions.map((s) => {
              const si = insights?.students.find((x) => x.sessionId === s.id);
              return (
                <tr key={s.id}>
                  <td>
                    {s.studentName} {si?.needsFollowUp && <span className="badge warn">follow up</span>}
                    {si && <div className="small muted">{si.summary}</div>}
                  </td>
                  <td>
                    {s.answers.length}/{lesson.plan.filter((p) => p.kind !== "explain").length} answered
                    {s.completedAt && <span className="badge good" style={{ marginInlineStart: 6 }}>done</span>}
                  </td>
                  <td>{studentScore(s)}</td>
                  <td>
                    {studentFlags(s).map((f) => (
                      <div key={f} className="badge bad" style={{ marginBlockEnd: 3 }}>
                        {f}
                      </div>
                    ))}
                    {studentFlags(s).length === 0 && <span className="muted">—</span>}
                  </td>
                  <td>{s.chat.filter((m) => m.role === "student").length}</td>
                  <td title={si?.questionQualityNote}>{si ? `${si.questionQuality}/5` : "—"}</td>
                  <td>
                    <button className="secondary" onClick={() => setOpenSession(openSession === s.id ? null : s.id)}>
                      {openSession === s.id ? "Hide" : "Details"}
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </section>

      {sessions
        .filter((s) => s.id === openSession)
        .map((s) => (
          <section key={s.id} className="card stack">
            <h2>{s.studentName}</h2>
            <div className="grid2">
              <div className="stack">
                <h3>Answers</h3>
                {lesson.plan.map((step, i) => {
                  const a = s.answers.find((x) => x.stepId === step.id);
                  if (step.kind === "explain" && !a) return null;
                  const ac = autoCheck(a);
                  return (
                    <div key={step.id}>
                      <b className="small">
                        Step {i + 1}: {step.title}
                      </b>{" "}
                      {ac.key === true && <span className="badge good">matches key</span>}
                      {ac.key === false && <span className="badge warn">check</span>}
                      <div style={{ whiteSpace: "pre-wrap" }}>{a?.text ?? <span className="muted">—</span>}</div>
                      {ac.checks.map((c) => (
                        <div key={c.label} className={`check ${c.ok ? "ok" : "bad"}`}>
                          {c.ok ? "✓" : "✗"} {c.label}
                        </div>
                      ))}
                      {ac.flags.map((f) => (
                        <div key={f} className="check bad">
                          ⚑ {f}
                        </div>
                      ))}
                      {step.expectedAnswer && <div className="small muted">Expected: {step.expectedAnswer}</div>}
                    </div>
                  );
                })}
              </div>
              <div className="stack">
                <h3>Conversation with the AI</h3>
                <div className="transcript">
                  {s.chat.length === 0 && <span className="muted">No messages.</span>}
                  {s.chat.map((m) => (
                    <div key={m.id} className={`bubble ${m.role}`}>
                      <div className="small" style={{ opacity: 0.7 }}>step {stepNo(m.stepId)}</div>
                      {m.text}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </section>
        ))}
    </main>
  );
}
