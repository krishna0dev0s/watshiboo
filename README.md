# WatshiBo: AI Career Coach

WatshiBo helps job seekers prepare with AI: industry insights, a personalized skill roadmap,
resume building and analysis, resume-to-job matching, AI cover letters, quizzes, and
company-specific mock interviews with feedback on every answer.

## Features

| Area | What it does |
| --- | --- |
| **Dashboard** | AI-estimated salary ranges (₹ lakhs), growth, demand, in-demand skills and trends for your industry, refreshed weekly. |
| **Skill roadmap** | A 4/6/8-week plan to close your skill gaps for a target role. |
| **Resume** | Builder with AI bullet improvement, PDF extractor, ATS-style analyzer, and **Job Match** (match score, missing keywords, bullet rewrites). |
| **Cover letters** | Generated from the job description plus your saved resume; editable, copy and download. |
| **Interview** | 10-question industry quizzes scored on the server, company/job-specific mock interviews with AI grading, and progress charts. |
| **LeetCode** | Explanations and solutions, cached per problem and language. |

## Tech stack

Next.js 16 (App Router) · React 19 · Tailwind CSS 4 · Clerk 7 · Prisma 7 + PostgreSQL ·
Google Gemini (`@google/genai`) · Inngest 4 · zod 4 · Recharts 3 · three.js

## Getting started

Requirements: **Node.js 22 or newer** and a PostgreSQL database.

```bash
pnpm install          # or npm install; runs `prisma generate`
cp .env.example .env.local   # then fill in the values
pnpm db:migrate       # apply migrations (prisma migrate deploy)
pnpm dev              # http://localhost:3000
```

For the weekly insight refresh in development, also run the Inngest dev server
(`npx inngest-cli dev`) with `INNGEST_DEV=1`.

### Scripts

| Script | Purpose |
| --- | --- |
| `dev` / `build` / `start` | Next.js. `build` runs `prisma generate` first. |
| `lint` | ESLint 10 with `eslint-config-next`. |
| `db:migrate` | Apply migrations (`prisma migrate deploy`). Run this on every deploy. |
| `db:migrate:dev` | Create a new migration while developing. |

## Environment variables

See [.env.example](.env.example). The required ones are `DATABASE_URL`, the two Clerk keys
and `GEMINI_API_KEY`. In production also set `CLERK_WEBHOOK_SIGNING_SECRET`,
`INNGEST_SIGNING_KEY`/`INNGEST_EVENT_KEY` and `NEXT_PUBLIC_SITE_URL`.

## Deploying (Vercel)

1. Set the environment variables above in the Vercel project.
2. Run `pnpm db:migrate` against the production database (or add it to the build step).
3. In Clerk, add a webhook to `https://<domain>/api/webhooks/clerk` for `user.updated` and
   `user.deleted`. Deleting a Clerk user then deletes all of their data.
4. In Inngest, sync the app at `https://<domain>/api/inngest`.

## How it's built

- **AI calls** all go through [lib/ai.js](lib/ai.js): structured JSON output validated with
  zod schemas ([lib/ai-schemas.js](lib/ai-schemas.js)), retries on 429/5xx, and clear errors.
  User text is wrapped as data to resist prompt injection.
- **Server actions** return `{ ok: false, error }` instead of throwing, so users see real
  messages in production ([lib/action-result.js](lib/action-result.js)).
- **Abuse protection**: auth on every API route ([proxy.js](proxy.js)), per-user rate limits,
  input length caps, PDF type and size checks ([lib/api-guard.js](lib/api-guard.js)).
- **Quiz integrity**: questions are signed with HMAC and scored on the server
  ([lib/quiz-token.js](lib/quiz-token.js)).

## Roadmap

**Reliability and security**
- Move rate limiting from in-memory to Upstash Redis (the in-memory limiter is per-instance on serverless).
- Add Sentry (or similar) for error and performance monitoring.
- Add `rehype-sanitize` to the markdown preview and a Content-Security-Policy header.
- Add tests: Vitest for `lib/`, Playwright for sign-in → onboarding → dashboard; run them in a GitHub Actions CI workflow with lint and build.

**Code health**
- Migrate to TypeScript, starting with `lib/` and the server actions.
- Switch to Prisma's new `prisma-client` generator.
- Stream long AI responses (cover letters, roadmaps) for faster perceived speed.

**Product**
- PDF export for resumes and cover letters.
- Account page to export or delete all of your data.
- Saved job-match history and a job tracker (applied / interviewing / offer).
- Voice mock interviews and spaced-repetition review of weak quiz topics.
- Privacy-friendly analytics (e.g. Plausible) and a paid tier for heavier AI usage.
