/**
 * Public competitive-programming numbers for the AI tools: Codeforces (its
 * official API) and LeetCode (the public GraphQL endpoint its own site uses,
 * which is unofficial and may change). Both are best-effort: a failure returns
 * null and the tools carry on without that source. Server-side only.
 */

export type CodeforcesStats = { handle: string; rating: number | null; maxRating: number | null; rank: string | null; contests: number; solved: number };
export type LeetcodeStats = { username: string; solved: number; easy: number; medium: number; hard: number; ranking: number | null };

/** "https://codeforces.com/profile/name" → "name". */
export const codeforcesHandle = (url: string | null) =>
  url?.match(/codeforces\.com\/profile\/([A-Za-z0-9_.-]{1,40})/i)?.[1] ?? null;

/** "https://leetcode.com/u/name/" or "https://leetcode.com/name" → "name". */
export const leetcodeUsername = (url: string | null) =>
  url?.match(/leetcode\.com\/(?:u\/)?([A-Za-z0-9_-]{1,40})\/?(?:[?#].*)?$/i)?.[1] ?? null;

async function getJson<T>(url: string, init?: RequestInit): Promise<T | null> {
  try {
    const res = await fetch(url, { ...init, cache: "no-store", signal: AbortSignal.timeout(12_000) });
    return res.ok ? ((await res.json()) as T) : null;
  } catch {
    return null;
  }
}

export async function fetchCodeforces(handle: string): Promise<CodeforcesStats | null> {
  const h = encodeURIComponent(handle);
  type Info = { status: string; result?: { rating?: number; maxRating?: number; rank?: string }[] };
  type Rating = { status: string; result?: unknown[] };
  type Status = { status: string; result?: { verdict?: string; problem: { contestId?: number; index: string; name: string } }[] };
  const [info, rating, status] = await Promise.all([
    getJson<Info>(`https://codeforces.com/api/user.info?handles=${h}`),
    getJson<Rating>(`https://codeforces.com/api/user.rating?handle=${h}`),
    getJson<Status>(`https://codeforces.com/api/user.status?handle=${h}&from=1&count=5000`),
  ]);
  if (info?.status !== "OK" || !info.result?.[0]) return null;
  const u = info.result[0];
  // Distinct problems with an accepted submission.
  const solved = new Set(
    (status?.result ?? []).filter((s) => s.verdict === "OK").map((s) => `${s.problem.contestId ?? ""}-${s.problem.index}-${s.problem.name}`)
  );
  return {
    handle,
    rating: u.rating ?? null,
    maxRating: u.maxRating ?? null,
    rank: u.rank ?? null,
    contests: rating?.result?.length ?? 0,
    solved: solved.size,
  };
}

export async function fetchLeetcode(username: string): Promise<LeetcodeStats | null> {
  type Data = {
    data?: {
      matchedUser?: {
        profile?: { ranking?: number };
        submitStatsGlobal?: { acSubmissionNum?: { difficulty: string; count: number }[] };
      } | null;
    };
  };
  const data = await getJson<Data>("https://leetcode.com/graphql", {
    method: "POST",
    headers: { "Content-Type": "application/json", Referer: "https://leetcode.com" },
    body: JSON.stringify({
      query:
        "query($u:String!){ matchedUser(username:$u){ profile{ ranking } submitStatsGlobal{ acSubmissionNum{ difficulty count } } } }",
      variables: { u: username },
    }),
  });
  const user = data?.data?.matchedUser;
  const counts = user?.submitStatsGlobal?.acSubmissionNum;
  if (!user || !counts) return null;
  const n = (d: string) => counts.find((c) => c.difficulty === d)?.count ?? 0;
  return { username, solved: n("All"), easy: n("Easy"), medium: n("Medium"), hard: n("Hard"), ranking: user.profile?.ranking ?? null };
}
