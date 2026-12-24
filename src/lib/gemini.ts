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

/**
 * Tried in turn when the first model is overloaded (HTTP 503) or over its
 * free quota (429): another fast free model first, then a slower larger one.
 */
const FALLBACK_MODELS = ["gemini-3.1-flash-lite", "gemini-3.8-flash"];

/** An error whose message is safe and useful to show in the admin. */
export class GeminiError extends Error {}

export const geminiConfigured = () => Boolean(process.env.GEMINI_API_KEY);

type GenerateResponse = {
  candidates?: { content?: { parts?: { text?: string }[] }; finishReason?: string }[];
  promptFeedback?: { blockReason?: string };
  error?: { message?: string };
};

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** A picture sent along with the text (base64, without the "data:" prefix). */
export type GeminiImage = { mime: string; data: string };

/** One request to one model. Returns the HTTP response, or null if it timed out. */
async function call(model: string, key: string, system: string, user: string, timeoutMs: number, images: GeminiImage[] = []) {
  try {
    return await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": key },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: system }] },
          contents: [
            {
              role: "user",
              parts: [...images.map((i) => ({ inlineData: { mimeType: i.mime, data: i.data } })), { text: user }],
            },
          ],
          generationConfig: { responseMimeType: "application/json", temperature: 0.4 },
        }),
        cache: "no-store",
        signal: AbortSignal.timeout(timeoutMs),
      }
    );
  } catch {
    return null;
  }
}

/** Ask for a JSON object. The caller validates the shape. */
export async function generateJson(system: string, user: string, images: GeminiImage[] = []): Promise<unknown> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new GeminiError("GEMINI_API_KEY is not set.");
  const first = process.env.GEMINI_MODEL?.trim() || DEFAULT_MODEL;
  const models = [first, ...FALLBACK_MODELS.filter((m) => m !== first)];

  // Google's free tier is often briefly overloaded. Each model gets two tries
  // (a short pause between them) before moving to the next; the whole thing is
  // kept under about 40 seconds so the admin action stays inside its time limit.
  const deadline = Date.now() + 40_000;
  let res: Response | null = null;
  let lastProblem = "busy";
  outer: for (const model of models) {
    for (let attempt = 0; attempt < 2; attempt++) {
      const left = deadline - Date.now();
      if (left < 4_000) break outer;
      res = await call(model, key, system, user, Math.min(left, 25_000), images);
      if (res?.ok) break outer;
      if (!res) {
        lastProblem = "timeout";
        break; // a timeout already used its share of time: try the next model
      }
      if (res.status === 429) {
        lastProblem = "quota";
        break; // this model's free quota is used up: try the next model
      }
      if (res.status === 404) {
        lastProblem = "missing";
        break; // model retired or misnamed: try the next model
      }
      if (res.status < 500) break outer; // a request problem no retry will fix
      lastProblem = "busy";
      await sleep(1_200);
    }
  }

  if (!res?.ok) {
    if (res && (res.status === 400 || res.status === 401 || res.status === 403)) {
      throw new GeminiError("Gemini rejected the request. Check GEMINI_API_KEY (and GEMINI_MODEL, if set).");
    }
    if (lastProblem === "quota") {
      throw new GeminiError("The Gemini free-tier limit is used up for now. Try again later (daily limits reset at midnight Pacific time).");
    }
    if (lastProblem === "timeout") {
      throw new GeminiError("Gemini did not answer in time (the free tier can be slow). Try again.");
    }
    if (lastProblem === "missing") {
      throw new GeminiError("The Gemini models this site uses were not found. Set GEMINI_MODEL to a current free model.");
    }
    throw new GeminiError("Gemini is overloaded right now (all free models were tried). Wait a minute and try again.");
  }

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
