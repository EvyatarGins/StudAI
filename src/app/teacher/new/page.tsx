"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

export default function NewLessonPage() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function create(form: HTMLFormElement) {
    setBusy(true);
    setError(null);
    const res = await fetch("/api/lessons", { method: "POST", body: new FormData(form) });
    const body = await res.json();
    setBusy(false);
    if (!res.ok) return setError(body.error ?? "Failed to create lesson");
    router.push(`/teacher/lessons/${body.id}`);
  }

  return (
    <main className="container stack" style={{ maxWidth: 820 }}>
      <Link href="/teacher">← Your lessons</Link>

      <form
        className="card stack"
        onSubmit={(e) => {
          e.preventDefault();
          void create(e.currentTarget);
        }}
      >
        <div>
          <h1>New lesson</h1>
          <p className="small muted" style={{ margin: 0 }}>
            Upload your presentation as a PDF (or paste the source material). StudAI generates the step-by-step lesson
            flow; you review it and set the AI guardrails before publishing.
          </p>
        </div>
        <div className="grid2">
          <label>
            Title
            <input name="title" required autoFocus placeholder="e.g. Adding fractions with unlike denominators" />
          </label>
          <div className="row">
            <label style={{ flex: 1 }}>
              Subject
              <select name="subject" defaultValue="math">
                <option value="math">Math</option>
                <option value="english">English</option>
              </select>
            </label>
            <label style={{ width: 110 }}>
              Grade
              <input name="gradeLevel" type="number" min={1} max={12} defaultValue={6} />
            </label>
          </div>
        </div>
        <label>
          <span>
            Learning objective <span className="muted small">(optional)</span>
          </span>
          <input name="objective" placeholder="What should students be able to do by the end?" />
        </label>
        <div className="grid2">
          <label>
            Presentation (PDF)
            <input name="file" type="file" accept="application/pdf" />
          </label>
          <label>
            …or paste source material
            <textarea name="text" rows={4} />
          </label>
        </div>
        {error && <p className="error">{error}</p>}
        <div className="row">
          <button type="submit" disabled={busy}>
            {busy ? "Uploading…" : "Create & generate lesson"}
          </button>
          <Link href="/teacher" className="button secondary">
            Cancel
          </Link>
        </div>
      </form>
    </main>
  );
}
