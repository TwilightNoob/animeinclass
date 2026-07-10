import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const quizSessions = sqliteTable("quiz_sessions", {
  id: text("id").primaryKey(),
  playerKey: text("player_key").notNull(),
  nickname: text("nickname"),
  status: text("status").notNull().default("active"),
  startedAt: text("started_at").notNull(),
  completedAt: text("completed_at"),
  totalScore: integer("total_score").notNull().default(0),
  fillScore: integer("fill_score").notNull().default(0),
  choiceScore: integer("choice_score").notNull().default(0),
  pixelScore: integer("pixel_score").notNull().default(0),
  questionsJson: text("questions_json").notNull(),
});

export const suggestedAnswers = sqliteTable("suggested_answers", {
  id: text("id").primaryKey(),
  questionId: text("question_id").notNull(),
  questionPrompt: text("question_prompt").notNull(),
  playerKey: text("player_key").notNull(),
  rawAnswer: text("raw_answer").notNull(),
  normalizedAnswersJson: text("normalized_answers_json").notNull(),
  status: text("status").notNull().default("pending"),
  createdAt: text("created_at").notNull(),
  reviewedAt: text("reviewed_at"),
});

export const questionOverrides = sqliteTable("question_overrides", {
  questionId: text("question_id").primaryKey(),
  questionJson: text("question_json").notNull(),
  updatedAt: text("updated_at").notNull(),
});
