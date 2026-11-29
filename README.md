# StudAI — single-lesson MVP

A teacher-configured lesson flow paired with a guardrailed AI tutor, built from the decisions in the
*AI Team Meetings Summary (#1 & #2)*. Design: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Built-in demo lessons

Seeded automatically from `demo_lessons/` (already published, no API key needed to open them):

| Lesson | Join code | Activity |
|---|---|---|
| Fractions in Action: Equivalence & Comparison (Math, Grade 4) | `MATH04` | Smoothie Station (fill a pitcher in eighths) |
| Reading Detective: Context Clues & Textual Evidence (English, Grade 7) | `READ07` | Evidence Detective Board (sort quotes into claims) |

Students see slides built from the pack. The pack PDF (with answer key) is teacher-only. The feedback view
checks answers against the key and flags the pack's known misconceptions without the AI. The tutor chat and
"Generate learning insights" need `ANTHROPIC_API_KEY`. Edit `src/lib/demoLessons.ts` and bump `SEED_VERSION` to re-seed.

## Demo flow

1. **Teacher** (`/teacher`): create a lesson → upload slides as PDF (or paste text) → Claude generates the
   step-by-step lesson flow → review/edit steps, set the **assistance** and **inquiry-freedom** guardrails →
   **Publish** → share the join code.
2. **Student** (`/student`): join with code + name → work through steps next to the slides, answer questions,
   and use the **side-panel AI tutor** (free text only).
3. **Teacher** (`/teacher/lessons/:id/feedback`): every student's answers + full AI conversation, and
   **Generate learning insights** for sticking points, question quality (AI literacy), and recommendations.

## Run

```bash
npm install
cp .env.example .env.local   # add ANTHROPIC_API_KEY (or use `ant auth login`)
npm run dev                  # http://localhost:3000
```

Data is stored in `data/` (JSON + uploaded PDFs, git-ignored). Delete the folder to reset the demo.

## Stack

Next.js 15 (App Router) · TypeScript · `@anthropic-ai/sdk` (model `claude-opus-5-5`) · Zod structured outputs.

| Path | What |
|---|---|
| `src/lib/ai/guardrails.ts` | Guardrail weights → tutor policy (the pedagogical core) |
| `src/lib/ai/lessonGenerator.ts` | PDF/text → structured lesson plan |
| `src/lib/ai/tutor.ts` | Streaming side-panel tutor |
| `src/lib/ai/insights.ts` | Post-lesson analysis for the teacher |
| `src/lib/db.ts` | Persistence (JSON file now; swap for Postgres here only) |
| `src/app/api/**` | REST routes (see architecture doc §5) |
