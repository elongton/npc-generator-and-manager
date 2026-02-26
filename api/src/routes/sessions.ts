import { FastifyInstance } from "fastify";
import { advanceSession, SessionAdvanceRequest } from "../lib/sessionAdvance";
import {
  addSessionAppearance,
  createSessionRecord,
  listSessions,
} from "../lib/sessionStore";

const validUnits: SessionAdvanceRequest["elapsedUnit"][] = ["days", "weeks", "months"];

export function sessionRoutes(app: FastifyInstance) {
  app.get("/sessions", async () => {
    return listSessions();
  });

  app.post<{ Body: { title?: string; date?: string; summary?: string } }>(
    "/sessions",
    async (request, reply) => {
      const body = request.body;
      if (!body || !body.title || !body.title.trim()) {
        reply.status(400).send({ message: "Title is required" });
        return;
      }
      try {
        const session = await createSessionRecord({
          title: body.title,
          date: body.date,
          summary: body.summary,
        });
        return { session };
      } catch (err) {
        request.log.error(err);
        reply.status(500).send({ message: "Unable to save session" });
      }
    },
  );

  app.post<{ Params: { id: string }; Body: { npcId?: string; note?: string } }>(
    "/sessions/:id/appearances",
    async (request, reply) => {
      const { id } = request.params;
      const { npcId, note } = request.body ?? {};
      if (!npcId) {
        reply.status(400).send({ message: "NPC id is required" });
        return;
      }
      try {
        const result = await addSessionAppearance(id, { npcId, note });
        return result;
      } catch (err) {
        request.log.error(err);
        const message = err instanceof Error ? err.message : "Unable to record appearance";
        if (message.toLowerCase().includes("not found")) {
          reply.status(404).send({ message });
        } else {
          reply.status(500).send({ message });
        }
      }
    },
  );

  app.post<{ Body: SessionAdvanceRequest }>("/sessions/advance", async (request, reply) => {
    const body = request.body;
    if (!body) {
      reply.status(400).send({ message: "Missing payload" });
      return;
    }
    if (typeof body.elapsedAmount !== "number" || body.elapsedAmount <= 0) {
      reply.status(400).send({ message: "Elapsed amount must be a positive number" });
      return;
    }
    if (!validUnits.includes(body.elapsedUnit)) {
      reply.status(400).send({ message: "Invalid elapsed unit" });
      return;
    }

    try {
      const result = await advanceSession({ ...body, simulate: Boolean(body.simulate) });
      return result;
    } catch (err) {
      request.log.error(err);
      reply.status(500).send({ message: "Unable to advance the session" });
    }
  });
}
