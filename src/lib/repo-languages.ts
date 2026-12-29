/**
 * Language shares of a repository, counted from its file tree.
 *
 * GitHub's /languages endpoint is recalculated some time after a push, so it
 * can still list a language whose files were just deleted. The file tree is
 * always current, so the shares are summed from it instead. No server code
 * here: this file is pure so it can be tested on its own.
 */

/** One entry of GitHub's recursive tree (`type` is "blob" for a file). */
export type TreeEntry = { path: string; type: string; size?: number };

/** Paths that are not the project's own source: dependencies, build output, lock files, minified files. */
export const SKIP_PATH =
  /(^|\/)(node_modules|vendor|dist|build|out|coverage|\.next|\.venv|venv|__pycache__|migrations|\.git|public|static|assets)\/|\.(min|bundle|d)\.[jt]s$|(^|\/)(package-lock\.json|pnpm-lock\.yaml|yarn\.lock|poetry\.lock)$/i;

/** File extension → language, named as GitHub names it. Anything not listed (images, JSON, Markdown…) is ignored. */
const BY_EXTENSION: Record<string, string> = {
  ts: "TypeScript",
  tsx: "TypeScript",
  mts: "TypeScript",
  cts: "TypeScript",
  js: "JavaScript",
  jsx: "JavaScript",
  mjs: "JavaScript",
  cjs: "JavaScript",
  py: "Python",
  go: "Go",
  java: "Java",
  kt: "Kotlin",
  kts: "Kotlin",
  rs: "Rust",
  php: "PHP",
  rb: "Ruby",
  cs: "C#",
  dart: "Dart",
  swift: "Swift",
  c: "C",
  h: "C",
  cpp: "C++",
  cc: "C++",
  cxx: "C++",
  hpp: "C++",
  html: "HTML",
  htm: "HTML",
  css: "CSS",
  scss: "SCSS",
  sass: "SCSS",
  vue: "Vue",
  svelte: "Svelte",
  sql: "SQL",
  sh: "Shell",
  bash: "Shell",
};

/** The language of one file, or null when it is not source code we count. */
export function languageOf(path: string): string | null {
  const name = path.split("/").pop() ?? "";
  if (/^Dockerfile(\..+)?$/i.test(name) || /\.dockerfile$/i.test(name)) return "Dockerfile";
  const dot = name.lastIndexOf(".");
  if (dot <= 0) return null;
  return BY_EXTENSION[name.slice(dot + 1).toLowerCase()] ?? null;
}

/** Language → share of the code in bytes, 0–100, largest first. Empty when nothing is counted. */
export function languagesFromTree(entries: TreeEntry[]): { name: string; percent: number }[] {
  const bytes = new Map<string, number>();
  for (const e of entries) {
    if (e.type !== "blob" || !e.size || SKIP_PATH.test(e.path)) continue;
    const language = languageOf(e.path);
    if (language) bytes.set(language, (bytes.get(language) ?? 0) + e.size);
  }
  const total = [...bytes.values()].reduce((a, b) => a + b, 0);
  if (!total) return [];
  return [...bytes.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([name, size]) => ({ name, percent: Math.round((size / total) * 100) }));
}
