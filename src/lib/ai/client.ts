import "server-only";
import Anthropic from "@anthropic-ai/sdk";

/** Resolves credentials from ANTHROPIC_API_KEY or an `ant auth login` profile. */
export const anthropic = new Anthropic();

export const MODEL = "claude-opus-5-5";

/** Gemini model for the student side-panel chat (cheap for demos). Override with GEMINI_MODEL. */
export const CHAT_MODEL = process.env.GEMINI_MODEL || "gemini-flash-lite-latest";

/** Server-side refusal fallback (beta): on a policy decline the API re-runs on a fallback model. */
export const fallbackParams = (): Pick<
  Anthropic.Beta.MessageCreateParamsStreaming,
  "betas" | "fallbacks"
> => ({
  betas: ["server-side-fallback-2026-07-01"],
  fallbacks: "default",
});
