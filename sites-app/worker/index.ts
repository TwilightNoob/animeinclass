import handler from "vinext/server/app-router-entry";
import {
  containsBannedContent,
  createSeedData,
  matchesAnswer,
  pixelRevealCount,
  scoreChoiceQuestion,
  scoreFillQuestion,
  scorePixelQuestion,
  type Question,
  type QuestionType,
} from "@anime-master/shared";

interface Env {
  ASSETS: Fetcher;
  DB: D1Database;
  ADMIN_USER?: string;
  ADMIN_PASSWORD?: string;
  JWT_SECRET?: string;
}

interface ExecutionContext {
  waitUntil(promise: Promise<unknown>): void;
  passThroughOnException(): void;
}

type SessionQuestion = {
  questionId: string;
  order: number;
  section: QuestionType;
  attempts: number;
  answered: boolean;
  scoreAwarded: number;
};

type SessionRow = {
  id: string;
  player_key: string;
  nickname: string | null;
  status: string;
  started_at: string;
  completed_at: string | null;
  total_score: number;
  fill_score: number;
  choice_score: number;
  pixel_score: number;
  questions_json: string;
};

const seed = createSeedData();
const baseQuestions = seed.questions.filter((question) => question.enabled && !containsBannedContent(question));
const QUESTION_COUNTS: Record<QuestionType, number> = { fill: 3, choice: 6, pixel: 3 };

async function ensureSchema(env: Env) {
  await env.DB.batch([
    env.DB.prepare("CREATE TABLE IF NOT EXISTS question_overrides (question_id text PRIMARY KEY NOT NULL, question_json text NOT NULL, updated_at text NOT NULL)"),
    env.DB.prepare("CREATE TABLE IF NOT EXISTS quiz_sessions (id text PRIMARY KEY NOT NULL, player_key text NOT NULL, nickname text, status text DEFAULT 'active' NOT NULL, started_at text NOT NULL, completed_at text, total_score integer DEFAULT 0 NOT NULL, fill_score integer DEFAULT 0 NOT NULL, choice_score integer DEFAULT 0 NOT NULL, pixel_score integer DEFAULT 0 NOT NULL, questions_json text NOT NULL)"),
    env.DB.prepare("CREATE TABLE IF NOT EXISTS suggested_answers (id text PRIMARY KEY NOT NULL, question_id text NOT NULL, question_prompt text NOT NULL, player_key text NOT NULL, raw_answer text NOT NULL, normalized_answers_json text NOT NULL, status text DEFAULT 'pending' NOT NULL, created_at text NOT NULL, reviewed_at text)"),
  ]);
}

function json(data: unknown, status = 200, headers: HeadersInit = {}) {
  return Response.json(data, { status, headers });
}

function uid(prefix: string) {
  return `${prefix}-${crypto.randomUUID()}`;
}

function publicQuestion(question: Question) {
  return {
    id: question.id,
    type: question.type,
    prompt: question.prompt,
    points: question.points,
    requiredCount: question.requiredCount,
    maxAttempts: question.maxAttempts,
    imageUrl: question.imageUrl,
    choices: question.choices.map(({ id, imageUrl, imageKind }) => ({ id, imageUrl, imageKind })),
  };
}

function shuffle<T>(items: T[]) {
  const copy = [...items];
  for (let index = copy.length - 1; index > 0; index -= 1) {
    const swap = crypto.getRandomValues(new Uint32Array(1))[0] % (index + 1);
    [copy[index], copy[swap]] = [copy[swap], copy[index]];
  }
  return copy;
}

async function allQuestions(env: Env) {
  const overrides = await env.DB.prepare("SELECT question_id, question_json FROM question_overrides").all<{
    question_id: string;
    question_json: string;
  }>();
  const byId = new Map(baseQuestions.map((question) => [question.id, question]));
  for (const row of overrides.results) {
    const parsed = JSON.parse(row.question_json) as Question;
    byId.set(row.question_id, parsed);
  }
  return [...byId.values()].filter((question) => question.enabled && !containsBannedContent(question));
}

async function getSession(env: Env, id: string) {
  const row = await env.DB.prepare("SELECT * FROM quiz_sessions WHERE id = ?").bind(id).first<SessionRow>();
  if (!row) throw new Error("SESSION_NOT_FOUND");
  return { row, questions: JSON.parse(row.questions_json) as SessionQuestion[] };
}

function sectionScores(row: SessionRow) {
  return { fill: row.fill_score, choice: row.choice_score, pixel: row.pixel_score };
}

function correctAnswersFor(question: Question) {
  return [...new Set(question.answers.map((answer) => answer.text))];
}

function correctChoiceLabelsFor(question: Question) {
  return question.choices.filter((choice) => choice.isCorrect).map((choice) => choice.label).filter(Boolean) as string[];
}

async function signAdmin(env: Env, value: string) {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(env.JWT_SECRET || "missing-production-secret"),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const signature = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(value));
  return btoa(String.fromCharCode(...new Uint8Array(signature))).replaceAll("+", "-").replaceAll("/", "_").replaceAll("=", "");
}

async function isAdmin(request: Request, env: Env) {
  const token = request.headers.get("cookie")?.match(/(?:^|;\s*)admin_token=([^;]+)/)?.[1];
  if (!token) return false;
  const [user, expires, signature] = token.split(".");
  if (!user || !expires || !signature || Number(expires) < Date.now()) return false;
  return user === (env.ADMIN_USER || "admin") && signature === (await signAdmin(env, `${user}.${expires}`));
}

async function requireAdmin(request: Request, env: Env) {
  return (await isAdmin(request, env)) ? null : json({ error: "UNAUTHORIZED" }, 401);
}

async function handleApi(request: Request, env: Env) {
  await ensureSchema(env);
  const url = new URL(request.url);
  const path = url.pathname;

  if (request.method === "GET" && path === "/api/stats") {
    const questions = await allQuestions(env);
    return json({
      questions: {
        fill: questions.filter((question) => question.type === "fill").length,
        choice: questions.filter((question) => question.type === "choice").length,
        pixel: questions.filter((question) => question.type === "pixel").length,
      },
      subjects: seed.subjects.length,
      characters: seed.characters.length,
    });
  }

  if (request.method === "GET" && path === "/api/leaderboard") {
    const rows = await env.DB.prepare(
      "SELECT id, nickname, total_score, fill_score, choice_score, pixel_score, completed_at FROM quiz_sessions WHERE status = 'completed' AND nickname IS NOT NULL ORDER BY total_score DESC, completed_at ASC LIMIT 50",
    ).all<Record<string, string | number>>();
    return json(rows.results.map((row) => ({
      id: row.id,
      nickname: row.nickname,
      totalScore: row.total_score,
      sectionScores: { fill: row.fill_score, choice: row.choice_score, pixel: row.pixel_score },
      completedAt: row.completed_at,
    })));
  }

  if (request.method === "POST" && path === "/api/quiz/start") {
    const body = await request.json<{ playerKey?: string }>();
    const playerKey = body.playerKey || uid("player");
    const questions = await allQuestions(env);
    const picked = (["fill", "choice", "pixel"] as QuestionType[]).flatMap((type) =>
      shuffle(questions.filter((question) => question.type === type)).slice(0, QUESTION_COUNTS[type]),
    );
    const id = uid("quiz");
    const sessionQuestions: SessionQuestion[] = picked.map((question, order) => ({
      questionId: question.id,
      order,
      section: question.type,
      attempts: 0,
      answered: false,
      scoreAwarded: 0,
    }));
    await env.DB.prepare(
      "INSERT INTO quiz_sessions (id, player_key, status, started_at, questions_json) VALUES (?, ?, 'active', ?, ?)",
    ).bind(id, playerKey, new Date().toISOString(), JSON.stringify(sessionQuestions)).run();
    return json({ sessionId: id, playerKey, questions: picked.map(publicQuestion) });
  }

  const answerMatch = path.match(/^\/api\/quiz\/([^/]+)\/questions\/([^/]+)\/answer$/);
  if (request.method === "POST" && answerMatch) {
    const [, sessionId, questionId] = answerMatch;
    const body = await request.json<{ answer?: string; selectedChoiceIds?: string[] }>();
    const session = await getSession(env, sessionId);
    const sessionQuestion = session.questions.find((item) => item.questionId === questionId);
    if (!sessionQuestion) return json({ error: "QUESTION_NOT_IN_SESSION" }, 404);
    const question = (await allQuestions(env)).find((item) => item.id === questionId);
    if (!question) return json({ error: "QUESTION_NOT_FOUND" }, 404);
    if (sessionQuestion.answered) {
      return json({
        correct: true,
        scoreAwarded: 0,
        totalScore: session.row.total_score,
        sectionScores: sectionScores(session.row),
        matchedCount: 0,
        requiredCount: question.requiredCount,
        finishedQuestion: true,
        correctAnswers: correctAnswersFor(question),
        correctChoiceIds: question.type === "choice" ? question.choices.filter((choice) => choice.isCorrect).map((choice) => choice.id) : undefined,
        correctChoiceLabels: question.type === "choice" ? correctChoiceLabelsFor(question) : undefined,
        revealAll: question.type === "pixel",
      });
    }
    sessionQuestion.attempts += 1;
    const scored = question.type === "fill"
      ? scoreFillQuestion(question, body.answer || "")
      : question.type === "choice"
        ? scoreChoiceQuestion(question, body.selectedChoiceIds || [])
        : scorePixelQuestion(question, body.answer || "", sessionQuestion.attempts);
    const maxAttempts = question.maxAttempts ?? 1;
    const finishedQuestion = scored.correct || question.type !== "pixel" || sessionQuestion.attempts >= maxAttempts;
    const awarded = finishedQuestion ? scored.scoreAwarded : 0;
    if (finishedQuestion) {
      sessionQuestion.answered = true;
      sessionQuestion.scoreAwarded = awarded;
    }
    const scores = sectionScores(session.row);
    if (finishedQuestion) scores[question.type] += awarded;
    const totalScore = session.row.total_score + awarded;
    await env.DB.prepare(
      "UPDATE quiz_sessions SET total_score = ?, fill_score = ?, choice_score = ?, pixel_score = ?, questions_json = ? WHERE id = ?",
    ).bind(totalScore, scores.fill, scores.choice, scores.pixel, JSON.stringify(session.questions), sessionId).run();
    const details = scored as typeof scored & { matchedAnswers?: string[]; correctChoiceIds?: string[] };
    return json({
      correct: scored.correct,
      scoreAwarded: awarded,
      totalScore,
      sectionScores: scores,
      matchedCount: scored.matchedCount,
      requiredCount: question.requiredCount,
      finishedQuestion,
      nextRevealCount: question.type === "pixel" && !finishedQuestion ? pixelRevealCount(sessionQuestion.attempts + 1) : undefined,
      correctAnswer: finishedQuestion && !scored.correct ? question.answers[0]?.text : undefined,
      correctAnswers: finishedQuestion ? correctAnswersFor(question) : undefined,
      matchedAnswers: question.type === "fill" ? details.matchedAnswers : undefined,
      correctChoiceIds: question.type === "choice" && finishedQuestion ? details.correctChoiceIds : undefined,
      correctChoiceLabels: question.type === "choice" && finishedQuestion ? correctChoiceLabelsFor(question) : undefined,
      revealAll: question.type === "pixel" && finishedQuestion,
    });
  }

  const suggestionMatch = path.match(/^\/api\/quiz\/([^/]+)\/questions\/([^/]+)\/suggestions$/);
  if (request.method === "POST" && suggestionMatch) {
    const [, sessionId, questionId] = suggestionMatch;
    const body = await request.json<{ answer?: string }>();
    const session = await getSession(env, sessionId);
    const question = (await allQuestions(env)).find((item) => item.id === questionId);
    const rawAnswer = body.answer?.trim() || "";
    if (!question || question.type !== "fill") return json({ error: "ONLY_FILL_QUESTIONS_SUPPORT_SUGGESTIONS" }, 400);
    if (!rawAnswer || containsBannedContent(rawAnswer)) return json({ error: "ANSWER_REQUIRED" }, 400);
    const normalizedAnswers = rawAnswer.split(/[\n,，、；\s]+/).map((item) => item.trim()).filter(Boolean);
    const suggestion = {
      id: uid("suggestion"), questionId, questionPrompt: question.prompt, playerKey: session.row.player_key,
      rawAnswer, normalizedAnswers, status: "pending", createdAt: new Date().toISOString(),
    };
    await env.DB.prepare(
      "INSERT INTO suggested_answers (id, question_id, question_prompt, player_key, raw_answer, normalized_answers_json, status, created_at) VALUES (?, ?, ?, ?, ?, ?, 'pending', ?)",
    ).bind(suggestion.id, questionId, question.prompt, session.row.player_key, rawAnswer, JSON.stringify(normalizedAnswers), suggestion.createdAt).run();
    return json(suggestion);
  }

  const finishMatch = path.match(/^\/api\/quiz\/([^/]+)\/finish$/);
  if (request.method === "POST" && finishMatch) {
    const body = await request.json<{ nickname?: string }>();
    const nickname = body.nickname?.trim();
    if (!nickname) return json({ error: "NICKNAME_REQUIRED" }, 400);
    const session = await getSession(env, finishMatch[1]);
    const completedAt = new Date().toISOString();
    await env.DB.prepare("UPDATE quiz_sessions SET nickname = ?, status = 'completed', completed_at = ? WHERE id = ?")
      .bind(nickname, completedAt, session.row.id).run();
    return json({ id: session.row.id, nickname, totalScore: session.row.total_score, sectionScores: sectionScores(session.row), completedAt });
  }

  if (request.method === "POST" && path === "/api/admin/login") {
    const body = await request.json<{ username?: string; password?: string }>();
    if (body.username !== (env.ADMIN_USER || "admin") || body.password !== env.ADMIN_PASSWORD) {
      return json({ error: "INVALID_CREDENTIALS" }, 401);
    }
    const expires = Date.now() + 12 * 60 * 60 * 1000;
    const value = `${body.username}.${expires}`;
    const token = `${value}.${await signAdmin(env, value)}`;
    return json({ ok: true }, 200, { "Set-Cookie": `admin_token=${token}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=43200` });
  }

  if (request.method === "POST" && path === "/api/admin/logout") {
    return json({ ok: true }, 200, { "Set-Cookie": "admin_token=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0" });
  }

  if (path.startsWith("/api/admin/")) {
    const rejected = await requireAdmin(request, env);
    if (rejected) return rejected;
  }

  if (request.method === "GET" && path === "/api/admin/questions") return json(await allQuestions(env));

  if (request.method === "GET" && path === "/api/admin/answer-suggestions") {
    const rows = await env.DB.prepare("SELECT * FROM suggested_answers ORDER BY created_at DESC").all<Record<string, string>>();
    return json(rows.results.map((row) => ({
      id: row.id, questionId: row.question_id, questionPrompt: row.question_prompt, playerKey: row.player_key,
      rawAnswer: row.raw_answer, normalizedAnswers: JSON.parse(row.normalized_answers_json), status: row.status,
      createdAt: row.created_at, reviewedAt: row.reviewed_at || undefined,
    })));
  }

  const questionPatch = path.match(/^\/api\/admin\/questions\/([^/]+)$/);
  if (request.method === "PATCH" && questionPatch) {
    const body = await request.json<Partial<Question>>();
    if (containsBannedContent(body)) return json({ error: "BANNED_CONTENT" }, 400);
    const current = (await allQuestions(env)).find((question) => question.id === questionPatch[1]);
    if (!current) return json({ error: "NOT_FOUND" }, 404);
    const updated = { ...current, ...body };
    await env.DB.prepare(
      "INSERT INTO question_overrides (question_id, question_json, updated_at) VALUES (?, ?, ?) ON CONFLICT(question_id) DO UPDATE SET question_json = excluded.question_json, updated_at = excluded.updated_at",
    ).bind(updated.id, JSON.stringify(updated), new Date().toISOString()).run();
    return json(updated);
  }

  const reviewMatch = path.match(/^\/api\/admin\/answer-suggestions\/([^/]+)\/(approve|reject)$/);
  if (request.method === "POST" && reviewMatch) {
    const [,, suggestionId, action] = reviewMatch;
    const row = await env.DB.prepare("SELECT * FROM suggested_answers WHERE id = ?").bind(suggestionId).first<Record<string, string>>();
    if (!row) return json({ error: "NOT_FOUND" }, 404);
    const reviewedAt = new Date().toISOString();
    await env.DB.prepare("UPDATE suggested_answers SET status = ?, reviewed_at = ? WHERE id = ?")
      .bind(action === "approve" ? "approved" : "rejected", reviewedAt, suggestionId).run();
    if (action === "approve") {
      const question = (await allQuestions(env)).find((item) => item.id === row.question_id);
      if (question?.type === "fill") {
        const additions = (JSON.parse(row.normalized_answers_json) as string[]).filter((item) =>
          !containsBannedContent(item) && !question.answers.some((answer) => [answer.text, ...answer.aliases].some((candidate) => matchesAnswer(item, candidate))),
        );
        question.answers.push(...additions.map((text, index) => ({ id: `ans-${question.id}-${suggestionId}-${index}`, text, aliases: [], answerGroup: text })));
        await env.DB.prepare(
          "INSERT INTO question_overrides (question_id, question_json, updated_at) VALUES (?, ?, ?) ON CONFLICT(question_id) DO UPDATE SET question_json = excluded.question_json, updated_at = excluded.updated_at",
        ).bind(question.id, JSON.stringify(question), reviewedAt).run();
      }
    }
    return json({ id: suggestionId, status: action === "approve" ? "approved" : "rejected", reviewedAt });
  }

  if (request.method === "POST" && path === "/api/admin/imports/bangumi") {
    await env.DB.prepare("DELETE FROM question_overrides").run();
    return json({ message: "已用内置精选题库完成重建。" });
  }

  return json({ error: "NOT_FOUND" }, 404);
}

const worker = {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    try {
      const url = new URL(request.url);
      if (url.pathname === "/health") return json({ ok: true, service: "anime-master-sites" });
      if (url.pathname.startsWith("/api/")) return await handleApi(request, env);
      return handler.fetch(request, env, ctx);
    } catch (error) {
      const message = error instanceof Error ? error.message : "INTERNAL_ERROR";
      if (message === "SESSION_NOT_FOUND") return json({ error: message }, 404);
      return json({ error: "INTERNAL_ERROR", detail: message }, 500);
    }
  },
};

export default worker;
