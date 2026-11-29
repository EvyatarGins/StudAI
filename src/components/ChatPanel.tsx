"use client";

import { useEffect, useRef, useState } from "react";
import type { ChatMessage } from "@/lib/types";

/**
 * Persistent side-panel tutor chat. Free-text input only — deliberately no pre-written
 * prompt buttons: learning to ask the AI good questions is part of the lesson.
 */
export function ChatPanel({
  sessionId,
  stepId,
  initial,
  disabled,
}: {
  sessionId: string;
  stepId: string;
  initial: ChatMessage[];
  disabled?: boolean;
}) {
  const [messages, setMessages] = useState<Array<Pick<ChatMessage, "id" | "role" | "text">>>(initial);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const logRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    logRef.current?.scrollTo({ top: logRef.current.scrollHeight });
  }, [messages]);

  async function send() {
    const text = draft.trim();
    if (!text || busy) return;
    setDraft("");
    setBusy(true);
    const replyId = `r-${Date.now()}`;
    setMessages((m) => [...m, { id: `s-${Date.now()}`, role: "student", text }, { id: replyId, role: "tutor", text: "" }]);

    try {
      const res = await fetch(`/api/sessions/${sessionId}/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text, stepId }),
      });
      if (!res.ok || !res.body) throw new Error((await res.json().catch(() => null))?.error ?? "Request failed");
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        const chunk = decoder.decode(value, { stream: true });
        setMessages((m) => m.map((msg) => (msg.id === replyId ? { ...msg, text: msg.text + chunk } : msg)));
      }
    } catch (err) {
      setMessages((m) =>
        m.map((msg) => (msg.id === replyId ? { ...msg, text: `(${(err as Error).message})` } : msg)),
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <aside className="chat-panel">
      <div className="chat-header">
        <h3>AI Tutor</h3>
        <div className="small muted">Ask in your own words. Say what you tried and what confuses you.</div>
      </div>
      <div className="chat-log" ref={logRef}>
        {messages.length === 0 && (
          <p className="small muted">
            Stuck? Try telling the tutor exactly which part you don&apos;t understand. Clear questions get better help.
          </p>
        )}
        {messages.map((m) => (
          <div key={m.id} className={`bubble ${m.role}`}>
            {m.text || "…"}
          </div>
        ))}
      </div>
      <form
        className="chat-form"
        onSubmit={(e) => {
          e.preventDefault();
          void send();
        }}
      >
        <textarea
          value={draft}
          placeholder={disabled ? "This lesson is closed" : "Type your question…"}
          disabled={disabled}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              void send();
            }
          }}
        />
        <button type="submit" disabled={busy || disabled || !draft.trim()}>
          Send
        </button>
      </form>
    </aside>
  );
}
