import Fastify from "fastify";
import { healthRoutes } from "./routes/health";
import { dbHealthRoutes } from "./routes/dbHealth";
import { npcRoutes } from "./routes/npcs";
import { sessionRoutes } from "./routes/sessions";
import { dataRoutes } from "./routes/data";

const app = Fastify({ logger: true });

// Basic CORS handling for local dev (frontend at 5173 hitting API at 3000).
// Allows override via ALLOWED_ORIGINS env var (comma-separated list or "*").
const allowedOrigins = (process.env.ALLOWED_ORIGINS ?? "http://localhost:5173")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

// Allow empty JSON bodies (Fastify defaults reject empty string when content-type is application/json).
// Frontend sometimes sends POST with Content-Type set but no body; treat it as {}.
app.addContentTypeParser(/^application\/json(;.*)?$/, { parseAs: "string" }, (req, body, done) => {
  const raw = typeof body === "string" ? body : body.toString();
  if (!raw || raw.trim() === "") {
    done(null, {});
    return;
  }
  try {
    const json = JSON.parse(raw);
    done(null, json);
  } catch (err) {
    done(err as Error);
  }
});

app.addHook("onRequest", async (request, reply) => {
  const originHeader = request.headers.origin;
  const requestOrigin = Array.isArray(originHeader) ? originHeader[0] : originHeader;

  const allowAny = allowedOrigins.includes("*");
  const allowOrigin = allowAny
    ? "*"
    : requestOrigin && allowedOrigins.includes(requestOrigin)
      ? requestOrigin
      : undefined;

  if (allowOrigin) {
    reply.header("Access-Control-Allow-Origin", allowOrigin);
  }

  reply.header("Access-Control-Allow-Methods", "GET,POST,PATCH,OPTIONS");
  reply.header("Access-Control-Allow-Headers", "Content-Type");
  reply.header("Vary", "Origin");

  if (request.method === "OPTIONS") {
    reply.status(204).send();
  }
});

async function main() {
  await app.register(healthRoutes);
  await app.register(dbHealthRoutes);
  await app.register(npcRoutes);
  await app.register(async (instance) => sessionRoutes(instance));
  await app.register(async (instance) => dataRoutes(instance));

  const port = Number(process.env.PORT ?? 3000);
  const host = "0.0.0.0";

  await app.listen({ port, host });
  app.log.info(`API listening on ${host}:${port}`);
}

main().catch((err) => {
  // eslint-disable-next-line no-console
  console.error(err);
  process.exit(1);
});
