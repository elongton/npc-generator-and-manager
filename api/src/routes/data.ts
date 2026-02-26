import { FastifyInstance } from "fastify";
import { exportData, importData, DataImportPayload } from "../lib/dataExport";

export function dataRoutes(app: FastifyInstance) {
  app.get("/data/export", async (request, reply) => {
    const payload = await exportData();
    reply.header(
      "Content-Disposition",
      `attachment; filename="npc-backup-${payload.exportedAt.replace(/[:]/g, "-")}.json"`,
    );
    return payload;
  });

  app.post<{ Body: DataImportPayload }>("/data/import", async (request, reply) => {
    const body = request.body;
    try {
      if (!body) {
        reply.status(400).send({ message: "Payload is required" });
        return;
      }
      const payload = await importData(body);
      return payload;
    } catch (err) {
      request.log.error(err);
      reply
        .status(400)
        .send({ message: err instanceof Error ? err.message : "Unable to import dataset" });
    }
  });
}
