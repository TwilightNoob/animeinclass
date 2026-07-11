# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project overview

**动漫高手** (Anime Master) — an anime trivia quiz web app. Players answer fill-in-the-blank, multi-image choice, and pixel-reveal questions drawn from a curated anime knowledge base. The app scores answers, maintains leaderboards, and supports admin review of user-submitted answer suggestions.

## Commands

```bash
# Development (from repo root)
npm run dev          # Start Vite dev server (frontend only, port 5173)
npm run dev:api      # Start api-gateway with tsx watch (port 3000)

# Build
npm run build        # Build shared package then all services and web app
npm run build:web    # Build frontend only
npm run build:api    # Build api-gateway only

# Database (requires DATABASE_URL in env, e.g. postgresql://anime_master:anime_master@localhost:5432/anime_master)
npm run db:generate  # Generate Prisma client
npm run db:push      # Push schema to PostgreSQL
npm run db:seed      # Seed PostgreSQL from the shared seed data

# Docker Compose (starts PostgreSQL + all services + web)
docker compose -f infra/docker-compose.yml up

# Data import (CLI)
npm run fetch:bangumi  # Run importer to print seed data counts
```

## Architecture

### Monorepo structure (npm workspaces)

```
packages/shared/        @anime-master/shared — Types, answer scoring, seed data generation
apps/web/               @anime-master/web — React 19 + Vite 7 frontend
services/api-gateway/   @anime-master/api-gateway — Main API server (Fastify)
services/content-service/  @anime-master/content-service — Content read API
services/quiz-service/  @anime-master/quiz-service — Quiz stats API
services/importer/      @anime-master/importer — CLI seed data importer
prisma/                 PostgreSQL schema + seed script
infra/                  Docker Compose for full-stack deployment
scripts/                Legacy extraction/import scripts
```

### Key architectural decisions

- **In-memory store**: The `api-gateway` runs entirely from an in-memory `store` object initialized from `createSeedData()`. There is no database dependency at runtime. The Prisma schema and `prisma/seed.ts` are for PostgreSQL persistence, but the running server does not use them.
- **Single frontend component**: `apps/web/src/App.tsx` contains the entire React app — client-side routing via `useState<Page>`, all quiz UI, admin panel, leaderboard. There is no React Router; navigation switches a `page` state variable.
- **Content filtering**: `containsBannedContent()` in `packages/shared/src/answer.ts` filters out the MHA/hero-academia franchise across the entire codebase — seed generation, answer submission, and question serving.
- **Seed data is code**: All quiz content (subjects, characters, questions, answers) is generated programmatically in `packages/shared/src/seed.ts`. This is the single source of truth for quiz content. External image URLs reference Bangumi CDN (`lain.bgm.tv`).

### Question types

| Type | ID | Mechanics |
|------|-----|-----------|
| `fill` | Fill-in-the-blank | Player types comma/space-separated answers; fuzzy-matched via `compactAnswer()` normalization (strips punctuation/spaces, case-insensitive substring matching). Must match `requiredCount` unique answer groups. |
| `choice` | Multi-image selection | 8 images displayed; player selects exactly `requiredCount`. Partial credit: `points * matchedCount / correctCount`. |
| `pixel` | Progressive reveal | 24-tile overlay on an image; tiles removed progressively each attempt (`pixelRevealCount`). Max 4 attempts, score decreases with attempts. |

### Answer scoring (`packages/shared/src/answer.ts`)

- `compactAnswer()` normalizes text: lowercase, strips CJK punctuation, brackets, whitespace.
- `matchesAnswer()` does bidirectional substring matching (min 2 chars).
- Fill questions group answers by `answerGroup` — matching multiple aliases in the same group only counts once.
- Choice questions award proportional points (floor division).

### API endpoints (api-gateway, port 3000)

- `GET /api/stats` — Question/subject/character counts
- `POST /api/quiz/start` — Create session, pick questions with exposure-penalty randomization
- `POST /api/quiz/:sessionId/questions/:questionId/answer` — Submit answer, returns `AnswerResult`
- `POST /api/quiz/:sessionId/questions/:questionId/suggestions` — Submit alternative answer for admin review
- `POST /api/quiz/:sessionId/finish` — Complete session, record leaderboard entry
- `GET /api/leaderboard` — Top 50
- `POST /api/admin/login` / `POST /api/admin/logout` — JWT cookie auth
- `GET /api/admin/questions` / `PATCH /api/admin/questions/:questionId` — Manage questions
- `GET/POST /api/admin/answer-suggestions/...` — Review user-submitted answers

### Frontend service dependencies

`apps/web/vite.config.ts` aliases `@anime-master/shared` directly to `packages/shared/src/index.ts` so the frontend imports shared types and scoring logic at dev time without a build step. The Vite dev server proxies nothing — the web app calls `VITE_API_BASE_URL` (defaults to `http://127.0.0.1:3000`) directly.

### Content services (content-service:3001, quiz-service:3002)

These are thinner services that also use in-memory `createSeedData()`. They exist as separate deployable units in the Docker Compose stack but are not called by the frontend directly — the api-gateway is the single entry point in practice.

## Tech stack

- **Runtime**: Node.js 22, TypeScript 5.8 (strict mode, ESNext modules)
- **Frontend**: React 19, Vite 7, lucide-react icons
- **Backend**: Fastify 5 with @fastify/cors, @fastify/cookie
- **Auth**: bcryptjs + jsonwebtoken (JWT in httpOnly cookie)
- **Validation**: Zod 4 (declared dependency, used for schema validation where applicable)
- **Database**: PostgreSQL 16 + Prisma 6 (schema defined, not used at runtime by api-gateway)
- **Container**: Docker Compose with postgres:16-alpine, node:22-alpine images
