import "server-only";
import { promises as fs } from "fs";
import path from "path";
import type { Lesson, StudentLesson, StudentSession } from "./types";
import { toStudentInteractive } from "./interactive";

/**
 * MVP persistence: one JSON file on disk. Every read/write goes through this module,
 * so swapping to Postgres later only changes this file (docs/ARCHITECTURE.md §7).
 */

const DATA_DIR = path.join(process.cwd(), "data");
const DB_FILE = path.join(DATA_DIR, "db.json");
export const UPLOAD_DIR = path.join(DATA_DIR, "uploads");

interface DbShape {
  lessons: Record<string, Lesson>;
  sessions: Record<string, StudentSession>;
}

// Serialize writes so concurrent requests can't clobber each other.
let queue: Promise<unknown> = Promise.resolve();

async function load(): Promise<DbShape> {
  try {
    return JSON.parse(await fs.readFile(DB_FILE, "utf8")) as DbShape;
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === "ENOENT") return { lessons: {}, sessions: {} };
    throw err;
  }
}

async function save(db: DbShape) {
  await fs.mkdir(DATA_DIR, { recursive: true });
  const tmp = `${DB_FILE}.tmp`;
  await fs.writeFile(tmp, JSON.stringify(db, null, 2));
  await fs.rename(tmp, DB_FILE);
}

function mutate<T>(fn: (db: DbShape) => T): Promise<T> {
  const run = queue.then(async () => {
    const db = await load();
    const result = fn(db);
    await save(db);
    return result;
  });
  queue = run.catch(() => undefined);
  return run;
}

// ---------- Lessons ----------

export async function listLessons(): Promise<Lesson[]> {
  const db = await load();
  return Object.values(db.lessons).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function getLesson(id: string): Promise<Lesson | null> {
  return (await load()).lessons[id] ?? null;
}

export async function findLessonByJoinCode(code: string): Promise<Lesson | null> {
  const db = await load();
  const c = code.trim().toUpperCase();
  return Object.values(db.lessons).find((l) => l.joinCode === c) ?? null;
}

export function saveLesson(lesson: Lesson): Promise<Lesson> {
  return mutate((db) => {
    lesson.updatedAt = new Date().toISOString();
    db.lessons[lesson.id] = lesson;
    return lesson;
  });
}

export function updateLesson(id: string, patch: (l: Lesson) => void): Promise<Lesson | null> {
  return mutate((db) => {
    const lesson = db.lessons[id];
    if (!lesson) return null;
    patch(lesson);
    lesson.updatedAt = new Date().toISOString();
    return lesson;
  });
}

/** Strips teacher-only fields. Everything sent to a student must go through this. */
export function toStudentLesson(lesson: Lesson): StudentLesson {
  return {
    id: lesson.id,
    title: lesson.title,
    subject: lesson.subject,
    hasPdf: Boolean(lesson.material.pdfFile),
    slides: lesson.slides ?? null,
    plan: lesson.plan.map(({ id, kind, title, instructions, slidePage, interactive }) => ({
      id,
      kind,
      title,
      instructions,
      slidePage,
      ...(interactive ? { interactive: toStudentInteractive(interactive) } : {}),
    })),
  };
}

// ---------- Sessions ----------

export async function getSession(id: string): Promise<StudentSession | null> {
  return (await load()).sessions[id] ?? null;
}

export async function listSessionsForLesson(lessonId: string): Promise<StudentSession[]> {
  const db = await load();
  return Object.values(db.sessions)
    .filter((s) => s.lessonId === lessonId)
    .sort((a, b) => a.startedAt.localeCompare(b.startedAt));
}

export function saveSession(session: StudentSession): Promise<StudentSession> {
  return mutate((db) => {
    db.sessions[session.id] = session;
    return session;
  });
}

/** Removes every student session of a lesson and its stale AI insights. Returns how many were removed. */
export function clearLessonResponses(lessonId: string): Promise<number> {
  return mutate((db) => {
    let removed = 0;
    for (const [id, s] of Object.entries(db.sessions)) {
      if (s.lessonId !== lessonId) continue;
      delete db.sessions[id];
      removed++;
    }
    const lesson = db.lessons[lessonId];
    if (lesson) {
      delete lesson.insights;
      lesson.updatedAt = new Date().toISOString();
    }
    return removed;
  });
}

export function updateSession(
  id: string,
  patch: (s: StudentSession) => void,
): Promise<StudentSession | null> {
  return mutate((db) => {
    const session = db.sessions[id];
    if (!session) return null;
    patch(session);
    return session;
  });
}
