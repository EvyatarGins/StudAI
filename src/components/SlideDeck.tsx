"use client";

import { useEffect, useState } from "react";
import type { Slide } from "@/lib/types";

/** Student-facing deck for built-in lessons. Follows the step's slide, but students can flip freely. */
export function SlideDeck({ slides, page }: { slides: Slide[]; page: number | null }) {
  const clamp = (n: number) => Math.min(Math.max(n, 1), slides.length);
  const [current, setCurrent] = useState(clamp(page ?? 1));

  useEffect(() => {
    setCurrent(clamp(page ?? 1));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page]);

  const slide = slides[current - 1];
  return (
    <section className="slide-deck">
      <div className="slide-toolbar">
        <button className="secondary" disabled={current === 1} onClick={() => setCurrent(current - 1)} aria-label="Previous slide">
          ←
        </button>
        <span className="small">
          Slide {current} of {slides.length} · <b>{slide.title}</b>
        </span>
        <button className="secondary" disabled={current === slides.length} onClick={() => setCurrent(current + 1)} aria-label="Next slide">
          →
        </button>
      </div>
      {/* Built-in slides are authored HTML from src/lib/demoLessons.ts (trusted), never user input. */}
      <div className="slide-body" dangerouslySetInnerHTML={{ __html: slide.html }} />
    </section>
  );
}
