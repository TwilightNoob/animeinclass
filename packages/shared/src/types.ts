export type QuestionType = "fill" | "choice" | "pixel";
export type ImageKind = "character" | "screenshot" | "crop" | "cover";
export type Difficulty = "easy" | "normal" | "hard";

export type Subject = {
  id: string;
  bangumiId?: number;
  title: string;
  titleCn: string;
  aliases: string[];
  score: number;
  tags: string[];
  disabled: boolean;
};

export type Character = {
  id: string;
  subjectId: string;
  name: string;
  aliases: string[];
  imageUrl: string;
  attributes: string[];
  isOrdinaryHuman?: boolean;
  isLongHairedMale?: boolean;
  hasEyePower?: boolean;
  isMasochist?: boolean;
};

export type ImageAsset = {
  id: string;
  url: string;
  kind: ImageKind;
  source: string;
  subjectId?: string;
  characterId?: string;
};

export type QuestionAnswer = {
  id: string;
  text: string;
  aliases: string[];
  answerGroup?: string;
  subjectId?: string;
  characterId?: string;
};

export type QuestionChoice = {
  id: string;
  imageUrl: string;
  imageKind: ImageKind;
  label?: string;
  subjectId?: string;
  characterId?: string;
  isCorrect: boolean;
};

export type Question = {
  id: string;
  type: QuestionType;
  prompt: string;
  difficulty: Difficulty;
  tags: string[];
  enabled: boolean;
  points: number;
  requiredCount: number;
  maxAttempts?: number;
  source: string;
  answers: QuestionAnswer[];
  choices: QuestionChoice[];
  imageUrl?: string;
};

export type PublicQuestion = {
  id: string;
  type: QuestionType;
  prompt: string;
  points: number;
  requiredCount: number;
  maxAttempts?: number;
  choices: Array<Pick<QuestionChoice, "id" | "imageUrl" | "imageKind">>;
  imageUrl?: string;
};

export type QuizSessionQuestion = {
  questionId: string;
  order: number;
  section: QuestionType;
  attempts: number;
  answered: boolean;
  scoreAwarded: number;
};

export type QuizSession = {
  id: string;
  playerKey: string;
  nickname?: string;
  status: "active" | "completed";
  startedAt: string;
  completedAt?: string;
  totalScore: number;
  sectionScores: Record<QuestionType, number>;
  questions: QuizSessionQuestion[];
};

export type LeaderboardEntry = {
  id: string;
  nickname: string;
  totalScore: number;
  sectionScores: Record<QuestionType, number>;
  completedAt: string;
};

export type AnswerResult = {
  correct: boolean;
  scoreAwarded: number;
  totalScore: number;
  sectionScores: Record<QuestionType, number>;
  matchedCount: number;
  requiredCount: number;
  finishedQuestion: boolean;
  nextRevealCount?: number;
  correctAnswer?: string;
  correctAnswers?: string[];
  matchedAnswers?: string[];
  correctChoiceIds?: string[];
  correctChoiceLabels?: string[];
  revealAll?: boolean;
};

export type SuggestedAnswer = {
  id: string;
  questionId: string;
  questionPrompt: string;
  playerKey: string;
  rawAnswer: string;
  normalizedAnswers: string[];
  status: "pending" | "approved" | "rejected";
  createdAt: string;
  reviewedAt?: string;
};

export type SeedData = {
  subjects: Subject[];
  characters: Character[];
  images: ImageAsset[];
  questions: Question[];
};
