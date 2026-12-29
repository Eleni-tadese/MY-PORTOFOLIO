/**
 * Read-only GitHub access for the admin's "import from GitHub" tools.
 * Uses the public REST API; an optional GITHUB_TOKEN raises the hourly limit
 * (60 → 5,000 requests) and allows private repositories. Server-side only.
 */

import { SKIP_PATH, languagesFromTree, type TreeEntry } from "./repo-languages";

const API = "https://api.github.com";

/** An error whose message is safe and useful to show in the admin. */
export class GithubError extends Error {}

export type RepoRef = { owner: string; repo: string };

/** Accepts "owner/repo" or any github.com URL of a repository. */
export function parseRepo(input: string): RepoRef | null {
  const m = input
    .trim()
    .replace(/^https?:\/\/(www\.)?github\.com\//i, "")
    .replace(/\.git$/i, "")
    .match(/^([A-Za-z0-9](?:[A-Za-z0-9-]{0,38}))\/([A-Za-z0-9._-]{1,100})(?:[/?#].*)?$/);
  return m ? { owner: m[1], repo: m[2] } : null;
}

/** "https://github.com/Name" → "Name". */
export function usernameFromProfile(url: string): string | null {
  const m = url.trim().match(/^https?:\/\/(?:www\.)?github\.com\/([A-Za-z0-9-]{1,39})\/?(?:[?#].*)?$/i);
  return m ? m[1] : null;
}

async function gh(path: string, raw = false): Promise<Response> {
  const token = process.env.GITHUB_TOKEN;
  // One retry: reading many files at once occasionally drops a connection.
  let res: Response | undefined;
  for (let attempt = 0; attempt < 2 && !res; attempt++) {
    try {
      res = await fetch(`${API}${path}`, {
        headers: {
          Accept: raw ? "application/vnd.github.raw+json" : "application/vnd.github+json",
          "X-GitHub-Api-Version": "2022-11-28",
          "User-Agent": "portfolio-admin",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        cache: "no-store",
        signal: AbortSignal.timeout(20_000),
      });
    } catch {
      if (attempt === 1) throw new GithubError("Could not reach GitHub. Check the connection and try again.");
    }
  }
  if (!res) throw new GithubError("Could not reach GitHub. Check the connection and try again.");
  if (res.status === 403 || res.status === 429) {
    if (res.headers.get("x-ratelimit-remaining") === "0" || res.status === 429) {
      throw new GithubError(
        token
          ? "GitHub's hourly request limit is used up. Try again in a while."
          : "GitHub's hourly limit for anonymous requests is used up. Try again in an hour, or add a free GITHUB_TOKEN to raise the limit."
      );
    }
    throw new GithubError("GitHub refused the request (403).");
  }
  if (res.status === 401) throw new GithubError("GITHUB_TOKEN was rejected by GitHub. Check or remove it.");
  return res;
}

async function json<T>(path: string): Promise<T | null> {
  const res = await gh(path);
  if (res.status === 404 || res.status === 409) return null; // missing, or empty repository
  if (!res.ok) throw new GithubError(`GitHub returned an error (${res.status}).`);
  return (await res.json()) as T;
}

async function text(path: string): Promise<string | null> {
  const res = await gh(path, true);
  if (!res.ok) return null;
  return res.text();
}

/* ------------------------------ Repositories ------------------------------ */

type ApiRepo = {
  name: string;
  full_name: string;
  html_url: string;
  description: string | null;
  homepage: string | null;
  language: string | null;
  topics?: string[];
  fork: boolean;
  archived: boolean;
  private: boolean;
  pushed_at: string | null;
  default_branch: string;
};

export type RepoSummary = {
  name: string;
  fullName: string;
  url: string;
  description: string;
  language: string | null;
  fork: boolean;
  archived: boolean;
  pushedAt: string | null;
  defaultBranch: string;
};

const summarize = (r: ApiRepo): RepoSummary => ({
  name: r.name,
  fullName: r.full_name,
  url: r.html_url,
  description: r.description ?? "",
  language: r.language,
  fork: r.fork,
  archived: r.archived,
  pushedAt: r.pushed_at,
  defaultBranch: r.default_branch,
});

/** One repository's summary, or null if it is missing or private. */
export async function getRepo(ref: RepoRef): Promise<RepoSummary | null> {
  const repo = await json<ApiRepo>(`/repos/${ref.owner}/${ref.repo}`);
  return repo ? summarize(repo) : null;
}

/** The user's own repositories, most recently pushed first (up to 100). */
export async function listRepos(username: string): Promise<RepoSummary[]> {
  const repos = await json<ApiRepo[]>(
    `/users/${encodeURIComponent(username)}/repos?per_page=100&sort=pushed&type=owner`
  );
  if (!repos) throw new GithubError(`GitHub user “${username}” was not found.`);
  return repos.map(summarize);
}

/* ------------------------------ Stack detection ---------------------------- */

/** Dependency name (lowercase) → the label used on the site. */
const DEPS: Record<string, string> = {
  react: "React",
  next: "Next.js",
  vue: "Vue",
  "@angular/core": "Angular",
  svelte: "Svelte",
  redux: "Redux",
  "@reduxjs/toolkit": "Redux",
  "react-redux": "Redux",
  tailwindcss: "Tailwind CSS",
  typescript: "TypeScript",
  express: "Express.js",
  fastify: "Fastify",
  "@nestjs/core": "NestJS",
  prisma: "Prisma",
  "@prisma/client": "Prisma",
  "drizzle-orm": "Drizzle ORM",
  mongoose: "MongoDB",
  mongodb: "MongoDB",
  pg: "PostgreSQL",
  postgres: "PostgreSQL",
  "@neondatabase/serverless": "PostgreSQL",
  psycopg2: "PostgreSQL",
  "psycopg2-binary": "PostgreSQL",
  psycopg: "PostgreSQL",
  mysql2: "MySQL",
  mysql: "MySQL",
  mysqlclient: "MySQL",
  pymysql: "MySQL",
  sqlite3: "SQLite",
  "better-sqlite3": "SQLite",
  django: "Django",
  djangorestframework: "Django REST Framework",
  fastapi: "FastAPI",
  flask: "Flask",
  sqlalchemy: "SQLAlchemy",
  torch: "PyTorch",
  tensorflow: "TensorFlow",
  "opencv-python": "OpenCV",
  "opencv-python-headless": "OpenCV",
  "scikit-learn": "scikit-learn",
  pandas: "pandas",
  numpy: "NumPy",
  pytest: "pytest",
  jest: "Jest",
  vitest: "Vitest",
  "socket.io": "Socket.IO",
  graphql: "GraphQL",
  "github.com/gin-gonic/gin": "Gin",
  "gorm.io/gorm": "GORM",
};
const NODE_SERVERS = new Set(["express", "fastify", "@nestjs/core", "koa"]);

/** GitHub language name → site label (languages not listed are ignored). */
const LANGUAGES: Record<string, string> = {
  TypeScript: "TypeScript",
  JavaScript: "JavaScript",
  Python: "Python",
  Go: "Go",
  "C++": "C++",
  C: "C",
  Java: "Java",
  Kotlin: "Kotlin",
  Rust: "Rust",
  PHP: "PHP",
  Dart: "Dart",
  HTML: "HTML5",
  CSS: "CSS3",
};

const MANIFESTS = new Set([
  "package.json",
  "requirements.txt",
  "pyproject.toml",
  "Pipfile",
  "go.mod",
]);

const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

function depsIn(file: string, body: string): string[] {
  const found = new Set<string>();
  if (file.endsWith("package.json")) {
    try {
      const pkg = JSON.parse(body) as Record<string, Record<string, string> | undefined>;
      const names = Object.keys({ ...pkg.dependencies, ...pkg.devDependencies });
      for (const n of names) {
        const label = DEPS[n.toLowerCase()];
        if (label) found.add(label);
        if (NODE_SERVERS.has(n.toLowerCase())) found.add("Node.js");
      }
    } catch {
      // Not valid JSON: ignore this file.
    }
    return [...found];
  }
  // Python / Go manifests: look for each known name as a whole token.
  for (const [name, label] of Object.entries(DEPS)) {
    const re = new RegExp(`(^|[\\s"'\\[,])${escapeRe(name)}(?=$|[\\s"'=<>~!\\[\\];,@])`, "im");
    if (re.test(body)) found.add(label);
  }
  return [...found];
}

/** A repository's whole file tree; `truncated` means GitHub cut it short (very large repositories). */
export type RepoTree = { entries: TreeEntry[]; truncated: boolean };

/**
 * One request for every file of a branch. Null when the tree cannot be read
 * (empty repository, or the request failed). Fetched once per fill and shared
 * by the language count, the stack scan and the list of source files.
 */
export async function fetchTree(ref: RepoRef, branch: string): Promise<RepoTree | null> {
  try {
    const tree = await json<{ tree: TreeEntry[]; truncated?: boolean }>(
      `/repos/${ref.owner}/${ref.repo}/git/trees/${encodeURIComponent(branch)}?recursive=1`
    );
    return tree ? { entries: tree.tree ?? [], truncated: Boolean(tree.truncated) } : null;
  } catch {
    return null;
  }
}

async function scanFiles(ref: RepoRef, tree: RepoTree | null, maxManifests: number) {
  const base = `/repos/${ref.owner}/${ref.repo}`;
  const paths = (tree?.entries ?? []).filter((t) => t.type === "blob").map((t) => t.path);
  const usable = paths.filter((p) => !/(^|\/)(node_modules|vendor|dist|build|\.venv|venv)\//.test(p));

  const manifests = usable
    .filter((p) => MANIFESTS.has(p.split("/").pop()!) && p.split("/").length <= 3)
    .sort((a, b) => a.split("/").length - b.split("/").length)
    .slice(0, maxManifests);

  const stack = new Set<string>();
  const bodies = await Promise.all(
    manifests.map((p) => text(`${base}/contents/${p.split("/").map(encodeURIComponent).join("/")}`))
  );
  bodies.forEach((body, i) => body && depsIn(manifests[i], body).forEach((s) => stack.add(s)));

  if (usable.some((p) => /(^|\/)(Dockerfile|docker-compose\.ya?ml|compose\.ya?ml)$/i.test(p))) stack.add("Docker");
  if (usable.some((p) => p.startsWith(".github/workflows/"))) stack.add("GitHub Actions");
  if (usable.some((p) => /\.ipynb$/.test(p))) stack.add("Jupyter");

  return { stack: [...stack], fileCount: usable.length, topLevel: [...new Set(usable.map((p) => p.split("/")[0]))].slice(0, 40) };
}

/* ------------------------------- Source code ------------------------------ */

export type CodeFile = { path: string; size: number };

/** File types worth reading to understand a project (no assets, lockfiles or build output). */
const CODE_FILE = /\.(tsx?|jsx?|mjs|cjs|py|go|java|kt|rs|php|rb|cs|dart|swift|sql|prisma|graphql|ya?ml|toml)$|(^|\/)(Dockerfile|Makefile|package\.json|requirements\.txt)$/i;

/** Every readable source file in a tree, with its size in bytes. */
export function listCode(tree: RepoTree | null): CodeFile[] {
  return (tree?.entries ?? [])
    .filter((t) => t.type === "blob" && CODE_FILE.test(t.path) && !SKIP_PATH.test(t.path) && (t.size ?? 0) > 0 && (t.size ?? 0) < 200_000)
    .map((t) => ({ path: t.path, size: t.size ?? 0 }));
}

/** Read several files; each is cut to `maxChars` and marked when cut. */
export async function readFiles(
  ref: RepoRef,
  paths: string[],
  maxChars: number
): Promise<{ path: string; text: string; cut: boolean }[]> {
  const base = `/repos/${ref.owner}/${ref.repo}/contents/`;
  const bodies = await Promise.all(paths.map((p) => text(base + p.split("/").map(encodeURIComponent).join("/"))));
  return paths.flatMap((path, i) => {
    const body = bodies[i];
    return body ? [{ path, text: body.slice(0, maxChars), cut: body.length > maxChars }] : [];
  });
}

/* --------------------------------- Inspect -------------------------------- */

export type RepoDetails = {
  summary: RepoSummary;
  homepage: string | null;
  topics: string[];
  /** Language → share of the code, 0–100, largest first. */
  languages: { name: string; percent: number }[];
  /** Languages, frameworks and tools detected from the code. */
  stack: string[];
  topLevel: string[];
  /** Readable source files, from the same file tree the languages were counted from. */
  codeFiles: CodeFile[];
  readme: string;
  /** Commits by the portfolio owner: count (capped at 100) and first lines. */
  myCommits: { count: number; capped: boolean; messages: string[] };
  contributors: number;
};

/** Everything we can learn about one repository without AI. */
export async function inspectRepo(ref: RepoRef, username: string | null): Promise<RepoDetails> {
  const base = `/repos/${ref.owner}/${ref.repo}`;
  const repo = await json<ApiRepo>(base);
  if (!repo) {
    throw new GithubError(
      "Repository not found. Check the address — private repositories need a GITHUB_TOKEN with access to them."
    );
  }

  // The file tree is fetched once and used for the languages, the stack and the source-file list.
  const treeRequest = fetchTree(ref, repo.default_branch);
  const [tree, readme, files, commits, contributors] = await Promise.all([
    treeRequest,
    text(`${base}/readme`),
    treeRequest.then((t) => scanFiles(ref, t, 5)),
    username
      ? json<{ commit: { message: string } }[]>(
          `${base}/commits?author=${encodeURIComponent(username)}&per_page=100`
        )
      : Promise.resolve(null),
    json<unknown[]>(`${base}/contributors?per_page=100`),
  ]);

  // Languages are counted from the file tree, which is current straight after a
  // push. GitHub's own /languages figure lags behind (it kept listing Python
  // after the Python files were deleted), so it is only the fallback for when
  // the tree could not be read or GitHub cut it short.
  let languages = tree && !tree.truncated ? languagesFromTree(tree.entries) : null;
  if (!languages) {
    const langs = await json<Record<string, number>>(`${base}/languages`);
    const total = Object.values(langs ?? {}).reduce((a, b) => a + b, 0) || 1;
    languages = Object.entries(langs ?? {})
      .map(([name, bytes]) => ({ name, percent: Math.round((bytes / total) * 100) }))
      .sort((a, b) => b.percent - a.percent);
  }

  // Languages first (5%+ of the code), then frameworks and tools.
  const main = languages.filter((l) => l.percent >= 5 && LANGUAGES[l.name]).map((l) => LANGUAGES[l.name]);
  const withoutMarkup = main.filter((l) => l !== "HTML5" && l !== "CSS3");
  const stack = [...new Set([...(files.stack.length || withoutMarkup.length ? withoutMarkup : main), ...files.stack])];

  // First lines only; merge commits say nothing about the work itself.
  const messages = [
    ...new Set(
      (commits ?? [])
        .map((c) => c.commit.message.split("\n")[0].trim())
        .filter((m) => m && !/^Merge (pull request|branch|remote-tracking)/i.test(m))
    ),
  ];

  return {
    summary: summarize(repo),
    homepage: repo.homepage?.trim() || null,
    topics: repo.topics ?? [],
    languages,
    stack,
    topLevel: files.topLevel,
    codeFiles: listCode(tree),
    readme: readme ?? "",
    myCommits: { count: commits?.length ?? 0, capped: (commits?.length ?? 0) >= 100, messages: messages.slice(0, 40) },
    contributors: contributors?.length ?? 0,
  };
}

/** A lighter scan used for skill suggestions: stack only, few requests. */
export async function detectStack(repo: RepoSummary): Promise<string[]> {
  const ref = parseRepo(repo.fullName);
  if (!ref) return [];
  const files = await scanFiles(ref, await fetchTree(ref, repo.defaultBranch), 2);
  const lang = repo.language && LANGUAGES[repo.language] ? [LANGUAGES[repo.language]] : [];
  return [...new Set([...lang, ...files.stack])];
}
