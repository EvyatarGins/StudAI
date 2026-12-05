import "server-only";

const GEMINI_URL = "https://generativelanguage.googleapis.com/v1beta/models";

/** Gemini model for the teacher's post-lesson insights. Override with GEMINI_INSIGHTS_MODEL. */
export const INSIGHTS_MODEL = process.env.GEMINI_INSIGHTS_MODEL || "gemini-flash-latest";
/** Used when the main model stays overloaded (503) after retries. */
export const INSIGHTS_FALLBACK_MODEL = process.env.GEMINI_INSIGHTS_FALLBACK_MODEL || "gemini-flash-lite-latest";

const RETRY_DELAYS_MS = [3000, 8000]; // waits between attempts on the same model
const RETRYABLE = new Set([429, 500, 502, 503, 504]);
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function callModel(model: string, body: string, apiKey: string): Promise<Response> {
  for (let attempt = 0; ; attempt++) {
    const res = await fetch(`${GEMINI_URL}/${model}:generateContent`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
      body,
    });
    if (res.ok || !RETRYABLE.has(res.status) || attempt >= RETRY_DELAYS_MS.length) return res;
    await sleep(RETRY_DELAYS_MS[attempt]);
  }
}

/**
 * One non-streaming Gemini call that returns JSON text. Uses the same GEMINI_API_KEY as the student tutor.
 * Retries transient errors (503 "high demand", 429, 5xx) and then falls back to a second model.
 * The caller validates the JSON (e.g. with zod).
 */
export async function geminiJson(opts: {
  model: string;
  system: string;
  user: string;
  maxOutputTokens: number;
}): Promise<string> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error("GEMINI_API_KEY is not set");

  const body = JSON.stringify({
    systemInstruction: { parts: [{ text: opts.system }] },
    contents: [{ role: "user", parts: [{ text: opts.user }] }],
    generationConfig: {
      responseMimeType: "application/json",
      maxOutputTokens: opts.maxOutputTokens,
      temperature: 0.3,
    },
  });

  let res = await callModel(opts.model, body, apiKey);
  if (!res.ok && RETRYABLE.has(res.status) && INSIGHTS_FALLBACK_MODEL !== opts.model) {
    console.warn(`Gemini ${opts.model} returned ${res.status}; falling back to ${INSIGHTS_FALLBACK_MODEL}`);
    res = await callModel(INSIGHTS_FALLBACK_MODEL, body, apiKey);
  }
  if (!res.ok) {
    if (res.status === 503 || res.status === 429)
      throw new Error("Gemini is busy right now (high demand). Please try again in a minute.");
    throw new Error(`Gemini ${res.status}: ${(await res.text()).slice(0, 300)}`);
  }

  const data = (await res.json()) as {
    candidates?: { content?: { parts?: { text?: string; thought?: boolean }[] }; finishReason?: string }[];
    promptFeedback?: { blockReason?: string };
  };
  if (data.promptFeedback?.blockReason) throw new Error(`Gemini blocked the request (${data.promptFeedback.blockReason}).`);
  const cand = data.candidates?.[0];
  if (cand?.finishReason === "SAFETY" || cand?.finishReason === "PROHIBITED_CONTENT")
    throw new Error("The model declined to analyze this lesson.");
  if (cand?.finishReason === "MAX_TOKENS") throw new Error("Insights were cut off (max tokens).");

  const text = (cand?.content?.parts ?? [])
    .filter((p) => !p.thought)
    .map((p) => p.text ?? "")
    .join("")
    .trim();
  if (!text) throw new Error("Gemini returned an empty response.");
  // JSON mode normally returns bare JSON; tolerate a code fence anyway.
  return text.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "");
}
