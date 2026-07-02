import cookie from "@fastify/cookie";
import cors from "@fastify/cors";
import { compareSync, hashSync } from "bcryptjs";
import Fastify from "fastify";
import jwt from "jsonwebtoken";
import {
  containsBannedContent,
  createSeedData,
  matchesAnswer,
  pixelRevealCount,
  scoreChoiceQuestion,
  scoreFillQuestion,
  scorePixelQuestion,
  type AnswerResult,
  type Character,
  type LeaderboardEntry,
  type PublicQuestion,
  type Question,
  type QuestionAnswer,
  type QuestionType,
  type QuizSession,
  type Subject,
  type SuggestedAnswer,
} from "@anime-master/shared";

const PORT = Number(process.env.PORT ?? 3000);
const JWT_SECRET = process.env.JWT_SECRET ?? "anime-master-local-secret";
const ADMIN_USER = process.env.ADMIN_USER ?? "admin";
const ADMIN_PASSWORD_HASH = process.env.ADMIN_PASSWORD_HASH || hashSync(process.env.ADMIN_PASSWORD || "anime-admin", 12);
const CORS_ORIGIN = process.env.CORS_ORIGIN?.split(",").map((origin) => origin.trim()).filter(Boolean);
const COOKIE_SECURE = process.env.COOKIE_SECURE === "true";
const QUESTION_COUNTS: Record<QuestionType, number> = { fill: 3, choice: 6, pixel: 3 };

type Store = {
  subjects: Subject[];
  characters: Character[];
  questions: Question[];
  sessions: QuizSession[];
  leaderboard: LeaderboardEntry[];
  exposures: Array<{ playerKey: string; questionId: string; shownAt: string; answered: boolean; score: number }>;
  answerSuggestions: SuggestedAnswer[];
};

const seed = createSeedData();
const store: Store = {
  subjects: seed.subjects,
  characters: seed.characters,
  questions: seed.questions,
  sessions: [],
  leaderboard: [],
  exposures: [],
  answerSuggestions: [],
};

function uid(prefix: string) {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;
}

function publicQuestion(question: Question): PublicQuestion {
  return {
    id: question.id,
    type: question.type,
    prompt: question.prompt,
    points: question.points,
    requiredCount: question.requiredCount,
    maxAttempts: question.maxAttempts,
    imageUrl: question.imageUrl,
    choices: question.choices.map((choice) => ({
      id: choice.id,
      imageUrl: choice.imageUrl,
      imageKind: choice.imageKind,
    })),
  };
}

function exposurePenalty(playerKey: string, question: Question) {
  const now = Date.now();
  const recent = store.exposures.filter((item) => item.playerKey === playerKey && item.questionId === question.id);
  const recentPenalty = recent.some((item) => now - Date.parse(item.shownAt) < 14 * 24 * 60 * 60 * 1000) ? 1000 : 0;
  const globalPenalty = store.exposures.filter((item) => item.questionId === question.id).length * 3;
  return recentPenalty + globalPenalty + Math.random();
}

function pickQuestions(playerKey: string, type: QuestionType, count: number) {
  return store.questions
    .filter((question) => question.enabled && question.type === type && !containsBannedContent(question))
    .sort((a, b) => exposurePenalty(playerKey, a) - exposurePenalty(playerKey, b))
    .slice(0, count);
}

function getQuestionOrThrow(questionId: string) {
  const question = store.questions.find((item) => item.id === questionId && item.enabled);
  if (!question) throw new Error("QUESTION_NOT_FOUND");
  return question;
}

function getSessionOrThrow(sessionId: string) {
  const session = store.sessions.find((item) => item.id === sessionId && item.status === "active");
  if (!session) throw new Error("SESSION_NOT_FOUND");
  return session;
}

function addScore(session: QuizSession, type: QuestionType, score: number) {
  session.sectionScores[type] += score;
  session.totalScore += score;
}

function correctAnswersFor(question: Question) {
  return question.answers.map((answer) => answer.text);
}

function correctChoiceLabelsFor(question: Question) {
  return question.choices.filter((choice) => choice.isCorrect).map((choice) => choice.label ?? choice.id);
}

function suggestionAnswer(id: string, text: string): QuestionAnswer {
  const trimmed = text.trim();
  return {
    id,
    text: trimmed,
    aliases: [],
    answerGroup: trimmed,
  };
}

function requireAdmin(token?: string) {
  if (!token) return false;
  try {
    const payload = jwt.verify(token, JWT_SECRET);
    return typeof payload === "object" && payload.sub === ADMIN_USER;
  } catch {
    return false;
  }
}

const app = Fastify({ logger: true });
await app.register(cors, {
  origin: CORS_ORIGIN?.length ? CORS_ORIGIN : true,
  credentials: true,
});
await app.register(cookie);

app.get("/health", async () => ({ ok: true, service: "api-gateway" }));

app.get("/api/stats", async () => ({
  questions: {
    fill: store.questions.filter((question) => question.enabled && question.type === "fill").length,
    choice: store.questions.filter((question) => question.enabled && question.type === "choice").length,
    pixel: store.questions.filter((question) => question.enabled && question.type === "pixel").length,
  },
  subjects: store.subjects.length,
  characters: store.characters.length,
}));

app.post<{ Body: { playerKey?: string } }>("/api/quiz/start", async (request) => {
  const playerKey = request.body.playerKey || uid("player");
  const selected = [
    ...pickQuestions(playerKey, "fill", QUESTION_COUNTS.fill),
    ...pickQuestions(playerKey, "choice", QUESTION_COUNTS.choice),
    ...pickQuestions(playerKey, "pixel", QUESTION_COUNTS.pixel),
  ];
  const session: QuizSession = {
    id: uid("session"),
    playerKey,
    status: "active",
    startedAt: new Date().toISOString(),
    totalScore: 0,
    sectionScores: { fill: 0, choice: 0, pixel: 0 },
    questions: selected.map((question, order) => ({
      questionId: question.id,
      order,
      section: question.type,
      attempts: 0,
      answered: false,
      scoreAwarded: 0,
    })),
  };
  store.sessions.push(session);
  store.exposures.push(
    ...selected.map((question) => ({
      playerKey,
      questionId: question.id,
      shownAt: new Date().toISOString(),
      answered: false,
      score: 0,
    })),
  );
  return {
    sessionId: session.id,
    playerKey,
    questions: selected.map(publicQuestion),
  };
});

app.post<{ Body: { answer?: string; selectedChoiceIds?: string[] }; Params: { sessionId: string; questionId: string } }>(
  "/api/quiz/:sessionId/questions/:questionId/answer",
  async (request, reply): Promise<AnswerResult> => {
    const session = getSessionOrThrow(request.params.sessionId);
    const sessionQuestion = session.questions.find((item) => item.questionId === request.params.questionId);
    if (!sessionQuestion) return reply.code(404).send({ error: "QUESTION_NOT_IN_SESSION" } as never);
    if (sessionQuestion.answered) {
      const question = getQuestionOrThrow(request.params.questionId);
      return {
        correct: true,
        scoreAwarded: 0,
        totalScore: session.totalScore,
        sectionScores: session.sectionScores,
        matchedCount: 0,
        requiredCount: question.requiredCount,
        finishedQuestion: true,
        correctAnswers: correctAnswersFor(question),
        correctChoiceIds: question.type === "choice" ? question.choices.filter((choice) => choice.isCorrect).map((choice) => choice.id) : undefined,
        correctChoiceLabels: question.type === "choice" ? correctChoiceLabelsFor(question) : undefined,
        revealAll: question.type === "pixel",
      };
    }

    const question = getQuestionOrThrow(request.params.questionId);
    sessionQuestion.attempts += 1;

    const scored =
      question.type === "fill"
        ? scoreFillQuestion(question, request.body.answer ?? "")
        : question.type === "choice"
          ? scoreChoiceQuestion(question, request.body.selectedChoiceIds ?? [])
          : scorePixelQuestion(question, request.body.answer ?? "", sessionQuestion.attempts);

    const maxAttempts = question.maxAttempts ?? 1;
    const finishedQuestion = scored.correct || question.type !== "pixel" || sessionQuestion.attempts >= maxAttempts;
    if (finishedQuestion) {
      sessionQuestion.answered = true;
      sessionQuestion.scoreAwarded = scored.scoreAwarded;
      addScore(session, question.type, scored.scoreAwarded);
      const exposure = store.exposures.find((item) => item.playerKey === session.playerKey && item.questionId === question.id);
      if (exposure) {
        exposure.answered = true;
        exposure.score = scored.scoreAwarded;
      }
    }

    const scoredDetails = scored as { matchedAnswers?: string[]; correctChoiceIds?: string[] };

    return {
      correct: scored.correct,
      scoreAwarded: scored.scoreAwarded,
      totalScore: session.totalScore,
      sectionScores: session.sectionScores,
      matchedCount: scored.matchedCount,
      requiredCount: question.requiredCount,
      finishedQuestion,
      nextRevealCount: question.type === "pixel" && !finishedQuestion ? pixelRevealCount(sessionQuestion.attempts + 1) : undefined,
      correctAnswer: finishedQuestion && !scored.correct ? question.answers[0]?.text : undefined,
      correctAnswers: finishedQuestion ? correctAnswersFor(question) : undefined,
      matchedAnswers: question.type === "fill" ? scoredDetails.matchedAnswers : undefined,
      correctChoiceIds: question.type === "choice" && finishedQuestion ? scoredDetails.correctChoiceIds : undefined,
      correctChoiceLabels: question.type === "choice" && finishedQuestion ? correctChoiceLabelsFor(question) : undefined,
      revealAll: question.type === "pixel" && finishedQuestion,
    };
  },
);

app.post<{ Body: { answer: string }; Params: { sessionId: string; questionId: string } }>(
  "/api/quiz/:sessionId/questions/:questionId/suggestions",
  async (request, reply) => {
    const session = getSessionOrThrow(request.params.sessionId);
    const question = getQuestionOrThrow(request.params.questionId);
    if (question.type !== "fill") return reply.code(400).send({ error: "ONLY_FILL_QUESTIONS_SUPPORT_SUGGESTIONS" });
    const rawAnswer = request.body.answer?.trim();
    if (!rawAnswer) return reply.code(400).send({ error: "ANSWER_REQUIRED" });
    if (containsBannedContent(rawAnswer)) return reply.code(400).send({ error: "BANNED_CONTENT" });
    const normalizedAnswers = rawAnswer
      .split(/[\n,，、;；\s]+/)
      .map((item) => item.trim())
      .filter(Boolean);
    const suggestion: SuggestedAnswer = {
      id: uid("suggestion"),
      questionId: question.id,
      questionPrompt: question.prompt,
      playerKey: session.playerKey,
      rawAnswer,
      normalizedAnswers,
      status: "pending",
      createdAt: new Date().toISOString(),
    };
    store.answerSuggestions.push(suggestion);
    return suggestion;
  },
);

app.post<{ Body: { nickname: string }; Params: { sessionId: string } }>("/api/quiz/:sessionId/finish", async (request, reply) => {
  const session = getSessionOrThrow(request.params.sessionId);
  const nickname = request.body.nickname?.trim();
  if (!nickname) return reply.code(400).send({ error: "NICKNAME_REQUIRED" });
  session.status = "completed";
  session.nickname = nickname;
  session.completedAt = new Date().toISOString();
  const entry: LeaderboardEntry = {
    id: uid("rank"),
    nickname,
    totalScore: session.totalScore,
    sectionScores: session.sectionScores,
    completedAt: session.completedAt,
  };
  store.leaderboard.push(entry);
  store.leaderboard.sort((a, b) => b.totalScore - a.totalScore || Date.parse(a.completedAt) - Date.parse(b.completedAt));
  return entry;
});

app.get("/api/leaderboard", async () => store.leaderboard.slice(0, 50));

app.post<{ Body: { username: string; password: string } }>("/api/admin/login", async (request, reply) => {
  if (request.body.username !== ADMIN_USER || !compareSync(request.body.password, ADMIN_PASSWORD_HASH)) {
    return reply.code(401).send({ error: "INVALID_CREDENTIALS" });
  }
  const token = jwt.sign({ sub: ADMIN_USER }, JWT_SECRET, { expiresIn: "12h" });
  reply.setCookie("admin_token", token, {
    httpOnly: true,
    sameSite: "lax",
    secure: COOKIE_SECURE,
    path: "/",
  });
  return { ok: true, token };
});

app.post("/api/admin/logout", async (_request, reply) => {
  reply.clearCookie("admin_token", { path: "/" });
  return { ok: true };
});

app.get("/api/admin/me", async (request, reply) => {
  if (!requireAdmin(request.cookies.admin_token)) return reply.code(401).send({ error: "UNAUTHORIZED" });
  return { username: ADMIN_USER };
});

app.get("/api/admin/questions", async (request, reply) => {
  if (!requireAdmin(request.cookies.admin_token)) return reply.code(401).send({ error: "UNAUTHORIZED" });
  return store.questions;
});

app.get("/api/admin/answer-suggestions", async (request, reply) => {
  if (!requireAdmin(request.cookies.admin_token)) return reply.code(401).send({ error: "UNAUTHORIZED" });
  return store.answerSuggestions.sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
});

app.post<{ Params: { suggestionId: string } }>("/api/admin/answer-suggestions/:suggestionId/approve", async (request, reply) => {
  if (!requireAdmin(request.cookies.admin_token)) return reply.code(401).send({ error: "UNAUTHORIZED" });
  const suggestion = store.answerSuggestions.find((item) => item.id === request.params.suggestionId);
  if (!suggestion) return reply.code(404).send({ error: "NOT_FOUND" });
  if (suggestion.status !== "pending") return suggestion;
  const question = store.questions.find((item) => item.id === suggestion.questionId && item.type === "fill");
  if (!question) return reply.code(404).send({ error: "QUESTION_NOT_FOUND" });
  const additions = suggestion.normalizedAnswers.filter(
    (item) =>
      item &&
      !containsBannedContent(item) &&
      !question.answers.some((answer) => [answer.text, ...answer.aliases].some((candidate) => matchesAnswer(item, candidate))),
  );
  question.answers.push(
    ...additions.map((item, index) => suggestionAnswer(`ans-${question.id}-${suggestion.id}-${index}`, item)),
  );
  suggestion.status = "approved";
  suggestion.reviewedAt = new Date().toISOString();
  return { suggestion, question };
});

app.post<{ Params: { suggestionId: string } }>("/api/admin/answer-suggestions/:suggestionId/reject", async (request, reply) => {
  if (!requireAdmin(request.cookies.admin_token)) return reply.code(401).send({ error: "UNAUTHORIZED" });
  const suggestion = store.answerSuggestions.find((item) => item.id === request.params.suggestionId);
  if (!suggestion) return reply.code(404).send({ error: "NOT_FOUND" });
  suggestion.status = "rejected";
  suggestion.reviewedAt = new Date().toISOString();
  return suggestion;
});

app.patch<{ Body: Partial<Question>; Params: { questionId: string } }>("/api/admin/questions/:questionId", async (request, reply) => {
  if (!requireAdmin(request.cookies.admin_token)) return reply.code(401).send({ error: "UNAUTHORIZED" });
  if (containsBannedContent(request.body)) return reply.code(400).send({ error: "BANNED_CONTENT" });
  const index = store.questions.findIndex((question) => question.id === request.params.questionId);
  if (index < 0) return reply.code(404).send({ error: "NOT_FOUND" });
  store.questions[index] = { ...store.questions[index], ...request.body };
  return store.questions[index];
});

app.get("/api/admin/subjects", async (request, reply) => {
  if (!requireAdmin(request.cookies.admin_token)) return reply.code(401).send({ error: "UNAUTHORIZED" });
  return store.subjects;
});

app.get("/api/admin/characters", async (request, reply) => {
  if (!requireAdmin(request.cookies.admin_token)) return reply.code(401).send({ error: "UNAUTHORIZED" });
  return store.characters;
});

app.get("/api/admin/images", async (request, reply) => {
  if (!requireAdmin(request.cookies.admin_token)) return reply.code(401).send({ error: "UNAUTHORIZED" });
  return seed.images;
});

app.post("/api/admin/imports/bangumi", async (request, reply) => {
  if (!requireAdmin(request.cookies.admin_token)) return reply.code(401).send({ error: "UNAUTHORIZED" });
  return {
    id: uid("import"),
    status: "completed",
    message: "本地演示导入已使用 curated seed 重建题库；PostgreSQL seed 可通过 npm run db:seed 写入。",
    counts: {
      fill: store.questions.filter((question) => question.type === "fill").length,
      choice: store.questions.filter((question) => question.type === "choice").length,
      pixel: store.questions.filter((question) => question.type === "pixel").length,
    },
  };
});

app.setErrorHandler((error: Error, _request, reply) => {
  if (error.message === "SESSION_NOT_FOUND" || error.message === "QUESTION_NOT_FOUND") {
    reply.code(404).send({ error: error.message });
    return;
  }
  app.log.error(error);
  reply.code(500).send({ error: "INTERNAL_ERROR" });
});

await app.listen({ port: PORT, host: "0.0.0.0" });
