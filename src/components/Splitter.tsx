"use client";

import { useRef, type CSSProperties } from "react";

/**
 * Draggable divider. `axis="x"` resizes horizontally (vertical bar), `axis="y"` vertically.
 * Reports the pointer movement since the drag started; the parent decides how to apply it.
 * Arrow keys nudge the divider so it stays usable without a mouse.
 */
export function Splitter({
  axis,
  label,
  className = "",
  style,
  onStart,
  onMove,
}: {
  axis: "x" | "y";
  label: string;
  className?: string;
  style?: CSSProperties;
  onStart: () => void;
  onMove: (delta: number) => void;
}) {
  const dragFrom = useRef<number | null>(null);
  const pos = (e: { clientX: number; clientY: number }) => (axis === "x" ? e.clientX : e.clientY);
  const KEY_STEP = 16;
  const back = axis === "x" ? "ArrowLeft" : "ArrowUp";
  const forward = axis === "x" ? "ArrowRight" : "ArrowDown";

  return (
    <div
      role="separator"
      aria-orientation={axis === "x" ? "vertical" : "horizontal"}
      aria-label={label}
      title={label}
      tabIndex={0}
      className={`splitter splitter-${axis} ${className}`}
      style={style}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        dragFrom.current = pos(e);
        onStart();
      }}
      onPointerMove={(e) => {
        if (dragFrom.current !== null) onMove(pos(e) - dragFrom.current);
      }}
      onPointerUp={() => {
        dragFrom.current = null;
      }}
      onPointerCancel={() => {
        dragFrom.current = null;
      }}
      onKeyDown={(e) => {
        if (e.key !== back && e.key !== forward) return;
        e.preventDefault();
        onStart();
        onMove(e.key === back ? -KEY_STEP : KEY_STEP);
      }}
    />
  );
}
