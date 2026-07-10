import type { Question, QuestionType } from "./types.js";

export const bannedPatterns = [/我的英雄学院/i, /my hero academia/i, /boku no hero/i, /hero-academia/i];

export function containsBannedContent(value: unknown) {
  return bannedPatterns.some((pattern) => pattern.test(JSON.stringify(value)));
}

export function compactAnswer(value: string) {
  return value
    .trim()
    .toLocaleLowerCase()
    .replace(/[《》「」『』【】（）()\[\]\s，,。、.：:；;！!？?~～\-—_\\/|"'“”‘’]/g, "");
}

export function matchesAnswer(input: string, candidate: string) {
  const user = compactAnswer(input);
  const target = compactAnswer(candidate);
  if (!user || !target) return false;
  if (user === target) return true;
  if (user.length >= 2 && target.includes(user)) return true;
  if (target.length >= 2 && user.includes(target)) return true;
  return false;
}

export function splitListAnswer(input: string) {
  return input
    .split(/[\n,，、;；\s]+/)
    .map(compactAnswer)
    .filter(Boolean);
}

export function scoreFillQuestion(question: Question, rawAnswer: string) {
  const userAnswers = splitListAnswer(rawAnswer);
  const matchedAnswerIds = new Set<string>();
  const matchedGroups = new Set<string>();
  const matchedAnswers: string[] = [];

  for (const userAnswer of userAnswers) {
    const match = question.answers.find((answer) =>
      [answer.text, ...answer.aliases].some((candidate) => matchesAnswer(userAnswer, candidate)),
    );
    if (!match) continue;
    const group = match.answerGroup ?? match.id;
    if (matchedGroups.has(group)) continue;
    matchedGroups.add(group);
    matchedAnswerIds.add(match.id);
    matchedAnswers.push(match.text);
  }

  const matchedCount = matchedAnswerIds.size;
  const correct = matchedCount >= question.requiredCount;
  return {
    correct,
    matchedCount,
    scoreAwarded: correct ? question.points : 0,
    matchedAnswerIds: [...matchedAnswerIds],
    matchedAnswers,
  };
}

export function scoreChoiceQuestion(question: Question, selectedChoiceIds: string[]) {
  const correctIds = question.choices.filter((choice) => choice.isCorrect).map((choice) => choice.id);
  const selected = new Set(selectedChoiceIds);
  const matchedCount = correctIds.filter((id) => selected.has(id)).length;
  const scoreAwarded = Math.floor((question.points * matchedCount) / Math.max(1, correctIds.length));
  return {
    correct: matchedCount === correctIds.length,
    matchedCount,
    scoreAwarded,
    correctChoiceIds: correctIds,
  };
}

export function pixelRevealCount(attempt: number) {
  return Math.min(24, (attempt * (attempt + 1)) / 2);
}

export function scorePixelQuestion(question: Question, rawAnswer: string, attempt: number) {
  const correct = question.answers.some((answer) =>
    [answer.text, ...answer.aliases].some((candidate) => matchesAnswer(rawAnswer, candidate)),
  );
  return {
    correct,
    matchedCount: correct ? 1 : 0,
    scoreAwarded: correct ? Math.max(1, 5 - attempt) : 0,
  };
}

export function sectionScoreKey(type: QuestionType) {
  return type;
}
