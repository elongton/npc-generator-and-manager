import { FastifyInstance } from "fastify";
import { promises as fs } from "fs";
import path from "path";

const dataPath = path.resolve(__dirname, "../../data/npcs.json");

export async function dbHealthRoutes(app: FastifyInstance) {
  app.get("/db/health", async () => {
    try {
      await fs.access(dataPath);
      return { ok: true, storeEnabled: true, note: "Local NPC store available" };
    } catch (err) {
      if ((err as NodeJS.ErrnoException).code === "ENOENT") {
        return { ok: true, storeEnabled: false, note: "NPC store not initialised yet" };
      }
      throw err;
    }
  });
}
