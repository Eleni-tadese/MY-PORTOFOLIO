# Eleni Tadese — Portfolio

Next.js 16 (App Router) · TypeScript · Tailwind CSS v4 · Postgres (Neon) via Drizzle · Cloudinary.

All site content is edited in the admin dashboard at **`/admin`**. The public
pages are statically generated and refreshed automatically whenever you save.

## What's on the site

A single scrolling page, plus a case-study page per project:

- **Hero** — name, rotating role, short intro, and buttons for work, CV and contact.
- **About** — what I do, services, education and certificates.
- **Projects** — a wall of framed screenshots; each opens its case study.
- **Experience** — a scroll-linked timeline.
- **Skills** — a tabbed explorer: Programming, Frontend, Backend, Databases, AI & Tools.
- **Contact** — email, GitHub, LinkedIn, LeetCode and Codeforces.

## Featured projects

| Project | What it is | Stack | Links |
| --- | --- | --- | --- |
| **Finot** — 2nd Place, AGT-HUB Hackathon | Management platform for a student fellowship: registration, courses, attendance, mentorship families, counseling and donations, in three languages. | React, TypeScript, Tailwind CSS, Django REST Framework, PostgreSQL, Docker, Chapa API | [Live](https://finot.pages.dev) · [Code](https://github.com/AGT-HUB-ASTU-Gibi-Gubaie/hackathon-2026-HIRUY) |
| **SraHub** — A2SV internship team project | A live job board connecting talent with employers across Ethiopia. | Next.js, Redux, Go | [Live](https://srahub-web.firaolkef.workers.dev/) · [Code](https://github.com/A2SV-ASTU/srahub) |
| **Evangadi Forum** | A community Q&A forum where users post questions, answer others and manage their own content. | React, Tailwind CSS, Node.js, Express, MySQL | [Live](https://evangadi-forum-bci5-pi.vercel.app/login) · [Code](https://github.com/Eleni-tadese/evangadi-forum) |
| **Job Match Tracker** | Tracks job applications and scores how well a resume fits each role. | FastAPI, SQLAlchemy, SQLite, Next.js, TypeScript, Tailwind CSS | [Code](https://github.com/Eleni-tadese/job-match-tracker) |

## Experience

- **AI Software Evaluation Contributor**, AfterQuery Experts — authoring software engineering benchmarks and evaluating AI-generated code.
- **Frontend Engineer**, A2SV Internship (SraHub) — building pages for a live job board in a 5-engineer Next.js team.
- **AI & Computer Vision Intern**, Ethronics Institute of Robotics and Autonomous Systems — built an Amharic OCR dataset and text-recognition pipelines.

## How it fits together

| Piece | Where |
| --- | --- |
| Database schema | `src/db/schema.ts` (migrations in `drizzle/`) |
| Content loader (cached, with fallback) | `src/lib/content.ts` |
| Seed / fallback content | `src/content/seed.ts` |
| Admin pages | `src/app/admin/(dashboard)/…` |
| Admin Server Actions (all writes) | `src/app/admin/actions.ts` |
| Input validation | `src/lib/validation.ts` |
| Auth (session, rate limit) | `src/lib/auth/*`, `src/proxy.ts` |
| Upload signing | `src/app/api/admin/upload-signature/route.ts` |

- **Caching:** pages read content through `getSiteContent()`, cached under one
  tag. Every admin save calls `revalidateContent()`, so the next visit renders
  fresh content; everything else is served statically.
- **Fallbacks:** with no `DATABASE_URL` or an empty database the site uses
  `src/content/seed.ts`. If the database is down during a build, the seed is
  used; if it goes down later, visitors keep getting the last published pages.
- **Security:** one admin account from environment variables (bcrypt hash),
  an 8-hour signed httpOnly session cookie, login rate-limited to 5 failures
  per IP per 15 minutes, `/admin` and `/api/admin` guarded in `proxy.ts` *and*
  in every page/action, and every input validated with Zod on the server.
  Image/CV URLs must point at your Cloudinary account or this site.

## Setup

1. **Install:** `npm install`
2. **Environment:** copy `.env.example` to `.env.local` and fill it in:
   - `DATABASE_URL` — Neon **pooled** connection string.
   - `ADMIN_EMAIL` — the email you'll sign in with.
   - `ADMIN_PASSWORD_HASH` — run `npm run admin:hash` and paste the output.
   - `SESSION_SECRET` — 32+ random characters (command in `.env.example`).
   - `CLOUDINARY_*` — from your Cloudinary dashboard.
3. **Database:** `npm run db:migrate` then `npm run db:seed` (imports the
   current content; it won't overwrite existing data unless you pass
   `-- --force`).
4. **Run:** `npm run dev` → http://localhost:3000 and http://localhost:3000/admin

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` / `build` / `start` | Next.js |
| `npm run db:generate` | Create a new migration after editing `src/db/schema.ts` |
| `npm run db:migrate` | Apply migrations to `DATABASE_URL` |
| `npm run db:seed` | Seed an empty database from `src/content/seed.ts` |
| `npm run db:studio` | Browse the database (Drizzle Studio) |
| `npm run admin:hash` | Generate `ADMIN_PASSWORD_HASH` for a new password |

## GitHub import (optional, free)

The admin can read a GitHub repository and fill the project form as a draft
("Fill from GitHub"), list repositories that are not in the portfolio yet, and
suggest skills found in the code. This uses GitHub's free API and needs no
setup. Two optional variables add to it:

- `GEMINI_API_KEY` — a free key from Google AI Studio. Turns on AI drafting of
  the project text. On the free tier Google may use the text sent to improve
  its products; only public repository content is sent.
- `GITHUB_TOKEN` — raises GitHub's limit from 60 to 5,000 requests an hour and
  allows private repositories.

The project editor can also take a 1600×1000 screenshot of a public page
(Microlink free API, no key) and store it in Cloudinary.

Nothing is published automatically: the result lands in the form for review.

## Changing the admin password

Run `npm run admin:hash`, put the new value in `ADMIN_PASSWORD_HASH` (locally
and on your host), and redeploy. To sign out every session immediately, also
change `SESSION_SECRET`.
