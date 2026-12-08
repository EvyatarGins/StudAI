"use client";

import { use, useEffect, useRef, useState, type CSSProperties } from "react";
import { ChatPanel } from "@/components/ChatPanel";
import { Splitter } from "@/components/Splitter";
import { SlideViewer } from "@/components/SlideViewer";
import { SlideDeck } from "@/components/SlideDeck";
import { FractionMix } from "@/components/FractionMix";
import { EvidenceBoard } from "@/components/EvidenceBoard";
import type { EvidenceBoardData, FractionMixData } from "@/lib/interactive";
import type { StudentLesson, StudentSession } from "@/lib/types";

const clamp = (n: number, lo: number, hi: number) => Math.min(Math.max(n, lo), hi);

export default function StudentLessonPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [lesson, setLesson] = useState<StudentLesson | null>(null);
  const [session, setSession] = useState<StudentSession | null>(null);
  const [answer, setAnswer] = useState("");
  const [saving, setSaving] = useState(false);
  const [tutorCollapsed, setTutorCollapsed] = useState(false);
  // Panel sizes set by dragging the dividers. infoH null = default split (flex 1 : 1).
  const [tutorW, setTutorW] = useState(380);
  const [infoH, setInfoH] = useState<number | null>(null);
  const layoutRef = useRef<HTMLDivElement>(null);
  const mainRef = useRef<HTMLElement>(null);
  const infoRef = useRef<HTMLDivElement>(null);
  const dragStart = useRef({ tutorW: 380, infoH: 0 });

  useEffect(() => {
    fetch(`/api/sessions/${id}`).then(async (r) => {
      if (!r.ok) return;
      const body = await r.json();
      setLesson(body.lesson);
      setSession(body.session);
    });
  }, [id]);

  const stepId = session?.currentStepId;
  useEffect(() => {
    setAnswer(session?.answers.find((a) => a.stepId === stepId)?.text ?? "");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stepId]);

  if (!lesson || !session) return <main className="container">Loading…</main>;

  const hasInfo = Boolean(lesson.slides || lesson.hasPdf);
  const idx = Math.max(0, lesson.plan.findIndex((s) => s.id === session.currentStepId));
  const step = lesson.plan[idx];
  const isInteractive = Boolean(step?.interactive);
  const needsAnswer = step && step.kind !== "explain" && !isInteractive;
  const savedAnswer = session.answers.find((a) => a.stepId === step?.id);
  const isLast = idx === lesson.plan.length - 1;
  const answered = new Set(session.answers.map((a) => a.stepId));

  async function submit(goToStepId?: string, override?: { text: string; data: unknown }) {
    if (!step) return;
    setSaving(true);
    const res = await fetch(`/api/sessions/${id}/answers`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        stepId: step.id,
        answer: override?.text ?? (needsAnswer ? answer : undefined),
        data: override?.data,
        goToStepId,
      }),
    });
    if (res.ok) setSession(await res.json());
    setSaving(false);
  }

  async function finish() {
    await submit();
    const res = await fetch(`/api/sessions/${id}/complete`, { method: "POST" });
    if (res.ok) setSession(await res.json());
  }

  return (
    <div
      ref={layoutRef}
      className={`lesson-layout${tutorCollapsed ? " tutor-collapsed" : ""}`}
      style={{ "--tutor-w": `${tutorW}px` } as CSSProperties}
    >
      <main ref={mainRef} className="lesson-main">
        <div className="row">
          <h2 style={{ margin: 0 }}>{lesson.title}</h2>
          <span className="spacer" />
          <span className="small muted">{session.studentName}</span>
        </div>

        <nav className="steps-nav" aria-label="Lesson steps">
          {lesson.plan.map((s, i) => (
            <button
              key={s.id}
              className={`${s.id === step?.id ? "active" : ""} ${answered.has(s.id) ? "done" : ""}`}
              onClick={() => submit(s.id)}
              disabled={saving}
            >
              {i + 1}
            </button>
          ))}
        </nav>

        {hasInfo && (
          <div
            ref={infoRef}
            className="lesson-pane lesson-pane-info"
            style={infoH !== null ? { flex: `0 0 ${infoH}px` } : undefined}
          >
            {lesson.slides ? (
              <SlideDeck slides={lesson.slides} page={step?.slidePage ?? null} />
            ) : (
              <SlideViewer lessonId={lesson.id} page={step?.slidePage ?? null} />
            )}
          </div>
        )}

        {hasInfo && step && (
          <Splitter
            axis="y"
            label="Drag to resize Info and Answer"
            onStart={() => {
              dragStart.current.infoH = infoRef.current?.getBoundingClientRect().height ?? 0;
            }}
            onMove={(d) => {
              // Leave room for the header, step buttons and a usable Answer area.
              const max = (mainRef.current?.clientHeight ?? 0) - 240;
              setInfoH(clamp(dragStart.current.infoH + d, 120, Math.max(120, max)));
            }}
          />
        )}

        {step && (
          <section className="card stack lesson-pane lesson-pane-answer">
            <div className="row">
              <span className="badge">{step.kind}</span>
              <h3 style={{ margin: 0 }}>
                Step {idx + 1}: {step.title}
              </h3>
            </div>
            <p style={{ whiteSpace: "pre-wrap", margin: 0 }}>{step.instructions}</p>
            {step.interactive?.type === "fraction-mix" && (
              <FractionMix
                key={step.id}
                config={step.interactive}
                initial={savedAnswer?.data as FractionMixData | undefined}
                disabled={Boolean(session.completedAt)}
                onSubmit={(text, data) => submit(undefined, { text, data })}
              />
            )}
            {step.interactive?.type === "evidence-board" && (
              <EvidenceBoard
                key={step.id}
                config={step.interactive}
                initial={savedAnswer?.data as EvidenceBoardData | undefined}
                disabled={Boolean(session.completedAt)}
                onSubmit={(text, data) => submit(undefined, { text, data })}
              />
            )}
            {needsAnswer && (
              <label>
                Your answer
                <textarea rows={4} value={answer} onChange={(e) => setAnswer(e.target.value)} />
              </label>
            )}
            <div className="row">
              <button className="secondary" disabled={idx === 0 || saving} onClick={() => submit(lesson.plan[idx - 1].id)}>
                Back
              </button>
              <span className="spacer" />
              {needsAnswer && (
                <button className="secondary" disabled={saving || !answer.trim()} onClick={() => submit()}>
                  Save answer
                </button>
              )}
              {!isLast ? (
                <button disabled={saving} onClick={() => submit(lesson.plan[idx + 1].id)}>
                  Next
                </button>
              ) : (
                <button disabled={saving || Boolean(session.completedAt)} onClick={finish}>
                  {session.completedAt ? "Finished ✓" : "Finish lesson"}
                </button>
              )}
            </div>
          </section>
        )}
      </main>

      {!tutorCollapsed && (
        <Splitter
          axis="x"
          label="Drag to resize AI Tutor"
          className="splitter-tutor"
          onStart={() => {
            dragStart.current.tutorW = tutorW;
          }}
          onMove={(d) => {
            // Dragging left (negative delta) widens the tutor.
            setTutorW(clamp(dragStart.current.tutorW - d, 260, Math.min(720, window.innerWidth * 0.6)));
          }}
        />
      )}
      <ChatPanel
        sessionId={id}
        stepId={step?.id ?? ""}
        initial={session.chat}
        disabled={Boolean(session.completedAt)}
        collapsed={tutorCollapsed}
        onToggleCollapsed={() => setTutorCollapsed((c) => !c)}
      />
    </div>
  );
}
