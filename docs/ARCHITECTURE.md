# StudAI — MVP Architecture

Source: *AI Team Meetings Summary (#1 & #2)*. This document turns the agreed decisions into a
buildable structure for the single-lesson demo.

## 1. What the MVP must demonstrate

| Product area (from meetings) | What we build |
|---|---|
| Lesson authoring | Teacher uploads a presentation (PDF) or pastes source text. Claude auto-generates a step-by-step lesson plan anchored to slide pages. Teacher reviews/edits, then publishes. |
| Student chat UX | Lesson flow on the left (slide + step task), **persistent side-panel chat** on the right. Free-text only — no pre-canned prompt buttons. |
| Teacher controls | Two guardrail weights per lesson: **Assistance level** (0–4) and **Inquiry freedom** (0–4), plus grade level and a "never reveal final answers" switch. Optional per-step override. |
| Teacher feedback | Post-lesson view: every student's submitted answers + full AI chat log + AI-generated learning insights (sticking points, question quality / AI-literacy, recommendations). |
| Scope & language | One in-class lesson, English UI, English or Math, clean codebase. |

Out of scope for the MVP (documented so we don't drift): multi-week curricula, homework/exams,
Hebrew/RTL, the web-overlay deployment model (see §7), auth/SSO, multi-school tenancy.

## 2. System overview

```
┌──────────────────────── Next.js app (single deployable) ────────────────────────┐
│                                                                                 │
│  /teacher ──────────────┐                     ┌────────────── /student          │
│  • create lesson        │                     │  • join with code + name        │
│  • review plan          │                     │  • slide + step task            │
│  • guardrail sliders    │                     │  • answer box                   │
│  • feedback dashboard   │                     │  • side-panel AI chat (stream)  │
│                         ▼                     ▼                                 │
│                 ┌──────────── API routes (/api/*) ────────────┐                 │
│                 │ lessons · sessions · chat · answers · insights│                │
│                 └───────┬───────────────────────┬──────────────┘                │
│                         │                       │                               │
│              ┌──────────▼─────────┐   ┌─────────▼──────────┐                    │
│              │  AI layer (lib/ai) │   │ Store (lib/db)     │                    │
│              │  lessonGenerator   │   │ JSON file (MVP) →  │                    │
│              │  tutor + guardrails│   │ swap for Postgres  │                    │
│              │  insights          │   │ behind same API    │                    │
│              └──────────┬─────────┘   └────────────────────┘                    │
└─────────────────────────┼───────────────────────────────────────────────────────┘
                          ▼
                   Claude API (claude-opus-5-5)
```

## 3. Domain model (`src/lib/types.ts`)

- **Lesson** — title, subject (`english` | `math`), gradeLevel, material (PDF path and/or text),
  `plan: LessonStep[]`, `guardrails`, `status` (`draft` → `published` → `closed`), `joinCode`.
- **LessonStep** — `kind` (`explain` | `question` | `practice` | `reflection`), title,
  instructions shown to the student, `slidePage` (anchors the presentation), optional
  `expectedAnswer` + `tutorNotes` (teacher/AI only, never shown to the student), optional
  per-step guardrail override.
- **Guardrails** — `assistanceLevel` 0–4, `inquiryFreedom` 0–4, `revealAnswers` boolean.
- **StudentSession** — one student in one lesson: name, current step, `answers[]`,
  `chat[]` (every message tagged with the step it happened on), timestamps.
- **LessonInsights** — class-level + per-student analysis produced after the lesson.

The chat log tagged by step is the **primary data asset** the team identified in Meeting #2:
it captures how students think, ask, and get unstuck, and it powers teacher feedback.

## 4. AI layer (`src/lib/ai`)

| Module | Call shape | Notes |
|---|---|---|
| `lessonGenerator.ts` | One `messages.parse` call with the uploaded PDF as a `document` block (or pasted text) and a Zod schema for the plan. | Structured output guarantees a valid plan. Teacher edits afterwards. |
| `guardrails.ts` | Pure function: guardrail weights → tutor policy text. | Deterministic and unit-testable; the pedagogical core. |
| `tutor.ts` | Streaming chat. Stable system prompt (lesson plan + policy, cached) → history → per-step context as mid-conversation system messages. | Server-side refusal fallback enabled. Free text only. |
| `insights.ts` | One `messages.parse` call over all sessions' answers + chat logs. | Produces sticking points, question-quality / AI-literacy signals, per-student notes, next-lesson recommendations. |

Guardrail ladder (what the weights mean):

| Level | Assistance (how much help) | Inquiry freedom (how far off-task) |
|---|---|---|
| 0 | Socratic questions only; never explains | Strictly the current step |
| 1 | Hints that point at the relevant idea | Current lesson topic only |
| 2 | Hints + explains concepts with *different* examples | Related topics briefly, then steer back |
| 3 | Partial worked steps on parallel problems | Broader subject curiosity welcomed |
| 4 | Full worked examples on parallel problems | Open exploration, light steering |

`revealAnswers=false` (default) always forbids giving the answer to the student's actual task,
at every level. The tutor also coaches prompt-craft: when a question is vague it asks the student
to sharpen it — this is the "teach students to talk to AI" goal.

## 5. API surface

| Method & path | Purpose |
|---|---|
| `GET/POST /api/lessons` | List / create (multipart upload → plan generated) |
| `GET/PATCH /api/lessons/:id` | Read / edit plan, guardrails, status |
| `GET /api/lessons/:id/material` | Serve the uploaded PDF to the slide viewer |
| `GET /api/lessons/:id/feedback` | Sessions + answers + chats for the teacher view |
| `POST /api/lessons/:id/insights` | Generate (and store) AI learning insights |
| `POST /api/sessions` | Student joins with `joinCode` + name |
| `GET /api/sessions/:id` | Session + student-safe lesson view (no expected answers) |
| `POST /api/sessions/:id/answers` | Submit an answer for a step / move step |
| `POST /api/sessions/:id/chat` | Send a message; streams the tutor reply (text/plain) |
| `POST /api/sessions/:id/complete` | Mark the student finished |

Data hygiene rule: anything returned to the student goes through `toStudentLesson()`, which
strips `expectedAnswer` and `tutorNotes`.

## 6. Directory layout

```
src/
  app/
    page.tsx                         landing: Teacher | Student
    teacher/page.tsx                 lesson list + create form
    teacher/lessons/[id]/page.tsx    plan review, guardrails, publish
    teacher/lessons/[id]/feedback/   post-lesson dashboard
    student/page.tsx                 join
    student/session/[id]/page.tsx    lesson flow + chat panel
    api/...                          routes in §5
  components/                        SlideViewer, ChatPanel, GuardrailSliders, ...
  lib/
    types.ts  db.ts  ids.ts
    ai/ client.ts guardrails.ts lessonGenerator.ts tutor.ts insights.ts schemas.ts
data/                                JSON store + uploads (git-ignored)
docs/ARCHITECTURE.md
```

## 7. Decisions deferred / next steps

- **Standalone vs. web overlay (Ofek).** MVP is standalone because it guarantees control of the
  flow and data capture. Keep the tutor/guardrail/insights layer UI-agnostic (it already is:
  everything goes through `/api/sessions/:id/chat`) so an overlay/extension can reuse it later.
- **Storage.** JSON file is fine for a demo on one machine; move to Postgres (Prisma/Drizzle)
  before multi-classroom pilots. Only `src/lib/db.ts` changes.
- **PPTX.** MVP accepts PDF (export from PowerPoint/Slides). Native PPTX → convert server-side later.
- **Hebrew/RTL.** After MVP validation; the UI uses logical CSS properties to ease the switch.
- **Live teacher view** during the lesson (polling the feedback endpoint) is a small follow-up.
