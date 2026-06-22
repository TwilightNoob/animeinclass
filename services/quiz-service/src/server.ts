import Fastify from "fastify";
import { createSeedData } from "@anime-master/shared";

const app = Fastify({ logger: true });
const seed = createSeedData();

app.get("/health", async () => ({ ok: true, service: "quiz-service" }));
app.get("/questions/counts", async () => ({
  fill: seed.questions.filter((question) => question.type === "fill").length,
  choice: seed.questions.filter((question) => question.type === "choice").length,
  pixel: seed.questions.filter((question) => question.type === "pixel").length,
}));

await app.listen({ port: Number(process.env.PORT ?? 3002), host: "0.0.0.0" });
