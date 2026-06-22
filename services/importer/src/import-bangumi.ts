import { containsBannedContent, createSeedData } from "@anime-master/shared";

const seed = createSeedData();
const counts = {
  subjects: seed.subjects.length,
  characters: seed.characters.length,
  fill: seed.questions.filter((question) => question.type === "fill").length,
  choice: seed.questions.filter((question) => question.type === "choice").length,
  pixel: seed.questions.filter((question) => question.type === "pixel").length,
  banned: seed.questions.filter(containsBannedContent).length,
};

console.log(JSON.stringify(counts, null, 2));
