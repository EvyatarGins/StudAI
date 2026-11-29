"use client";

/**
 * Keeps the teacher's presentation as the visual anchor of the lesson.
 * MVP: the browser's built-in PDF viewer, jumped to the step's page. Swap for pdf.js later
 * if we need page-exact rendering or annotations.
 */
export function SlideViewer({ lessonId, page }: { lessonId: string; page: number | null }) {
  const src = `/api/lessons/${lessonId}/material#page=${page ?? 1}&view=FitH&toolbar=0`;
  // key forces a reload when the page changes (hash changes alone don't navigate embedded PDFs reliably)
  return <iframe key={src} className="slide-frame" src={src} title="Lesson slides" />;
}
