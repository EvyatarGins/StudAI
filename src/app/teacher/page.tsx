"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { Lesson } from "@/lib/types";

const STATUS_BADGE: Record<Lesson["status"], string> = {
  generating: "warn",
  draft: "",
  published: "good",
  closed: "",
  failed: "bad",
};

const STATUS_LABEL: Record<Lesson["status"], string> = {
  generating: "Generating…",
  draft: "Draft",
  published: "Live",
  closed: "Closed",
  failed: "Failed",
};

export default function TeacherHome() {
  const [lessons, setLessons] = useState<Lesson[] | null>(null);

  useEffect(() => {
    const load = () => fetch("/api/lessons").then(async (r) => setLessons(await r.json()));
    void load();
    const t = setInterval(load, 5000); // keeps "Generating…" cards up to date
    return () => clearInterval(t);
  }, []);

  return (
    <main className="container stack">
      <div className="row">
        <div>
          <h1 style={{ margin: 0 }}>Your lessons</h1>
          {lessons && (
            <span className="small muted">
              {lessons.length} lesson{lessons.length === 1 ? "" : "s"} ·{" "}
              {lessons.filter((l) => l.status === "published").length} live
            </span>
          )}
        </div>
        <span className="spacer" />
        <Link href="/teacher/new" className="button">
          + New lesson
        </Link>
      </div>

      {lessons === null && <p className="muted">Loading…</p>}

      {lessons?.length === 0 && (
        <div className="card stack" style={{ alignItems: "center", textAlign: "center", padding: "3rem" }}>
          <h2>No lessons yet</h2>
          <p className="muted" style={{ margin: 0 }}>
            Upload a presentation and StudAI builds the lesson flow for you.
          </p>
          <Link href="/teacher/new" className="button">
            + Create your first lesson
          </Link>
        </div>
      )}

      {lessons && lessons.length > 0 && (
        <div className="lesson-grid">
          {lessons.map((l) => (
            <article key={l.id} className={`lesson-card subject-${l.subject}`}>
              <div className="lesson-card-top">
                <span className="small lesson-card-subject">
                  {l.subject === "math" ? "Math" : "English"} · Grade {l.gradeLevel}
                </span>
                <span className={`badge ${STATUS_BADGE[l.status]}`}>{STATUS_LABEL[l.status]}</span>
              </div>
              <Link href={`/teacher/lessons/${l.id}`} className="lesson-card-title">
                {l.title}
              </Link>
              {l.objective && <p className="small muted lesson-card-objective">{l.objective}</p>}
              <div className="lesson-card-meta small muted">
                <span>{l.plan.length} steps</span>
                {l.plan.some((s) => s.interactive) && <span>· interactive activity</span>}
                {l.builtIn && <span>· built-in</span>}
              </div>
              <div className="lesson-card-footer">
                {l.status === "published" ? (
                  <span className="small">
                    Join code <b className="lesson-card-code">{l.joinCode}</b>
                  </span>
                ) : (
                  <span className="small muted">Not open to students</span>
                )}
                <span className="spacer" />
                <Link href={`/teacher/lessons/${l.id}/feedback`} className="small">
                  Feedback
                </Link>
                <Link href={`/teacher/lessons/${l.id}`} className="button secondary small">
                  Open
                </Link>
              </div>
            </article>
          ))}
          <Link href="/teacher/new" className="lesson-card lesson-card-new">
            <span className="lesson-card-plus">+</span>
            <span>New lesson</span>
          </Link>
        </div>
      )}
    </main>
  );
}
