/** Helpers for comparing and grouping skill names found on GitHub. */

/** "Express.js", "express" and "ExpressJS" all compare equal. */
export const normSkill = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9+#]/g, "")
    .replace(/js$/, "");

/** Which skill group a detected skill belongs in; anything else goes to "AI & Tools". */
const CATEGORY: Record<string, string[]> = {
  Programming: ["TypeScript", "JavaScript", "Python", "Go", "C++", "C", "Java", "Kotlin", "Rust", "PHP", "Dart"],
  Frontend: ["React", "Next.js", "Vue", "Angular", "Svelte", "Redux", "Tailwind CSS", "HTML5", "CSS3"],
  Backend: ["Node.js", "Express.js", "Fastify", "NestJS", "Django", "Django REST Framework", "FastAPI", "Flask", "Gin", "GraphQL", "Socket.IO"],
  Databases: ["PostgreSQL", "MySQL", "SQLite", "MongoDB", "Prisma", "Drizzle ORM", "SQLAlchemy", "GORM"],
};

export const groupForSkill = (skill: string) =>
  Object.entries(CATEGORY).find(([, names]) => names.includes(skill))?.[0] ?? "AI & Tools";
