/**
 * Minimal client for the Gemini API free tier (Google AI Studio key in
 * GEMINI_API_KEY). Used only by the admin to draft project text; nothing here
 * runs for public visitors. On the free tier Google may use the text sent to
 * improve its products, so only public repository content is sent.
 */

/**
 * A free-tier text model. Measured on 2026-12-18 with a ~1,500-token request:
 * this "flash-lite" model answered in about 2 s, while the larger free "flash"
 * models took about 38 s — too slow for a button in the admin and close to the
 * hosting time limit. Override with GEMINI_MODEL if Google retires it.
 */
const DEFAULT_MODEL = "gemini-3.5-flash-lite";

/** An error whose message is safe and useful to show in the admin. */
export class GeminiError extends Error {}

export const geminiConfigured = () => Boolean(process.env.GEMINI_API_KEY);

type GenerateResponse = {
  candidates?: { content?: { parts?: { text?: string }[] }; finishReason?: string }[];
  promptFeedback?: { blockReason?: string };
  error?: { message?: string };
};

/** Ask for a JSON object. The caller validates the shape. */
export async function generateJson(system: string, user: string): Promise<unknown> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new GeminiError("GEMINI_API_KEY is not set.");
  const model = process.env.GEMINI_MODEL?.trim() || DEFAULT_MODEL;

  let res: Response;
  try {
    res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": key },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: system }] },
          contents: [{ role: "user", parts: [{ text: user }] }],
          generationConfig: { responseMimeType: "application/json", temperature: 0.4 },
        }),
        cache: "no-store",
        signal: AbortSignal.timeout(40_000),
      }
    );
  } catch {
    throw new GeminiError("Gemini did not answer in time (the free tier can be slow). Try again.");
  }

  if (res.status === 429) {
    throw new GeminiError("The Gemini free-tier limit is used up for now. Try again later (daily limits reset at midnight Pacific time).");
  }
  if (res.status === 400 || res.status === 401 || res.status === 403) {
    throw new GeminiError("Gemini rejected the request. Check GEMINI_API_KEY (and GEMINI_MODEL, if set).");
  }
  if (res.status === 404) {
    throw new GeminiError(`Gemini model “${model}” was not found. Set GEMINI_MODEL to a current free model.`);
  }
  if (!res.ok) throw new GeminiError(`Gemini returned an error (${res.status}). Try again later.`);

  const data = (await res.json()) as GenerateResponse;
  if (data.promptFeedback?.blockReason) {
    throw new GeminiError(`Gemini declined this content (${data.promptFeedback.blockReason}).`);
  }
  const candidate = data.candidates?.[0];
  const out = (candidate?.content?.parts ?? []).map((p) => p.text ?? "").join("").trim();
  if (!out) throw new GeminiError("Gemini returned an empty answer. Try again.");
  if (candidate?.finishReason === "MAX_TOKENS") throw new GeminiError("Gemini's answer was cut off. Try again.");

  try {
    // JSON mode should return bare JSON; strip a code fence just in case.
    return JSON.parse(out.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, ""));
  } catch {
    throw new GeminiError("Gemini's answer was not valid JSON. Try again.");
  }
}
