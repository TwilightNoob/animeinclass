import { PrismaClient } from "@prisma/client";
import { hash } from "bcryptjs";
import { createSeedData } from "@anime-master/shared";

const prisma = new PrismaClient();

async function main() {
  const seed = createSeedData();
  const subjectIds = new Set(seed.subjects.map((subject) => subject.id));
  const characterIds = new Set(seed.characters.map((character) => character.id));

  await prisma.answerAttempt.deleteMany();
  await prisma.quizSessionQuestion.deleteMany();
  await prisma.quizSession.deleteMany();
  await prisma.questionExposure.deleteMany();
  await prisma.suggestedAnswer.deleteMany();
  await prisma.questionAnswer.deleteMany();
  await prisma.questionChoice.deleteMany();
  await prisma.question.deleteMany();

  for (const subject of seed.subjects) {
    await prisma.subject.upsert({
      where: { id: subject.id },
      update: subject,
      create: subject,
    });
  }

  for (const character of seed.characters) {
    await prisma.character.upsert({
      where: { id: character.id },
      update: character,
      create: character,
    });
  }

  for (const asset of seed.images) {
    await prisma.imageAsset.upsert({
      where: { id: asset.id },
      update: asset,
      create: asset,
    });
  }

  for (const question of seed.questions) {
    await prisma.question.upsert({
      where: { id: question.id },
      update: {
        type: question.type,
        prompt: question.prompt,
        difficulty: question.difficulty,
        tags: question.tags,
        enabled: question.enabled,
        points: question.points,
        requiredCount: question.requiredCount,
        maxAttempts: question.maxAttempts,
        source: question.source,
        imageUrl: question.imageUrl,
      },
      create: {
        id: question.id,
        type: question.type,
        prompt: question.prompt,
        difficulty: question.difficulty,
        tags: question.tags,
        enabled: question.enabled,
        points: question.points,
        requiredCount: question.requiredCount,
        maxAttempts: question.maxAttempts,
        source: question.source,
        imageUrl: question.imageUrl,
      },
    });
    await prisma.questionAnswer.deleteMany({ where: { questionId: question.id } });
    await prisma.questionChoice.deleteMany({ where: { questionId: question.id } });
    for (const answer of question.answers) {
      await prisma.questionAnswer.create({
        data: {
          id: answer.id,
          questionId: question.id,
          text: answer.text,
          aliases: answer.aliases,
          answerGroup: answer.answerGroup,
          subjectId: answer.subjectId && subjectIds.has(answer.subjectId) ? answer.subjectId : undefined,
          characterId: answer.characterId && characterIds.has(answer.characterId) ? answer.characterId : undefined,
        },
      });
    }
    for (const choice of question.choices) {
      await prisma.questionChoice.create({
        data: {
          id: choice.id,
          questionId: question.id,
          imageUrl: choice.imageUrl,
          imageKind: choice.imageKind,
          label: choice.label,
          subjectId: choice.subjectId && subjectIds.has(choice.subjectId) ? choice.subjectId : undefined,
          characterId: choice.characterId && characterIds.has(choice.characterId) ? choice.characterId : undefined,
          isCorrect: choice.isCorrect,
        },
      });
    }
  }

  await prisma.adminUser.upsert({
    where: { username: "admin" },
    update: {},
    create: {
      id: "admin",
      username: "admin",
      passwordHash: await hash("anime-admin", 12),
    },
  });

  console.log(`Seeded ${seed.subjects.length} subjects, ${seed.characters.length} characters, ${seed.questions.length} questions.`);
}

main()
  .finally(async () => prisma.$disconnect())
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
