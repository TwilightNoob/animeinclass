import Fastify from "fastify";
import { createSeedData } from "@anime-master/shared";

const app = Fastify({ logger: true });
const seed = createSeedData();

app.get("/health", async () => ({ ok: true, service: "content-service" }));
app.get("/subjects", async () => seed.subjects);
app.get("/characters", async () => seed.characters);
app.get("/questions", async () => seed.questions);

await app.listen({ port: Number(process.env.PORT ?? 3001), host: "0.0.0.0" });
