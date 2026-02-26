import { FastifyInstance } from "fastify";
import {
  appendNpc,
  appendTimelineEvent,
  getNpcById,
  listNpcs,
  updateNpc,
  updateNpcPortrait,
} from "../lib/npcStore";
import type { StoredNpc } from "../lib/npcStore";
import { generateNpc, type GuidedNpcOptions } from "../lib/npcGenerator";
import { buildGeneratedPortrait, type PortraitContext } from "../lib/portraitGenerator";

export async function npcRoutes(app: FastifyInstance) {
  app.get("/npcs", async () => {
    return listNpcs();
  });

  app.post("/npcs/generate", async (request) => {
    const body = request.body as Partial<GuidedNpcOptions> | undefined;
    const npcOptions: GuidedNpcOptions | undefined = body
      ? {
          prompt: body.prompt,
          tone: body.tone,
          setting: body.setting,
          dangerLevel: body.dangerLevel,
        }
      : undefined;
    const npcData = generateNpc(npcOptions);
    const created = await appendNpc(npcData);
    return { npc: created };
  });

  app.patch<{ Params: { id: string } }>("/npcs/:id", async (request, reply) => {
    const { id } = request.params;
    try {
      const patch = request.body as Partial<StoredNpc>;
      const updated = await updateNpc(id, patch);
      return { npc: updated };
    } catch (err) {
      reply.status(404).send({ message: "NPC not found" });
    }
  });

  app.post<{ Params: { id: string } }>("/npcs/:id/notes", async (request, reply) => {
    const { id } = request.params;
    const body = request.body as { note?: string; sessionLabel?: string; elapsed?: string };
    const noteText = body.note?.trim();
    if (!noteText) {
      reply.status(400).send({ message: "Note cannot be empty" });
      return;
    }
    try {
      const updated = await appendTimelineEvent(id, {
        type: "note",
        title: "Quick note",
        detail: noteText,
        sessionLabel: body.sessionLabel,
        elapsed: body.elapsed,
      });
      return { npc: updated };
    } catch (err) {
      reply.status(404).send({ message: "NPC not found" });
    }
  });

  app.post<{ Params: { id: string } }>("/npcs/:id/portrait", async (request, reply) => {
    const { id } = request.params;
    const npc = await getNpcById(id);
    if (!npc) {
      reply.status(404).send({ message: "NPC not found" });
      return;
    }
    const context: PortraitContext = {
      appearance: npc.appearance,
      prompt: npc.prompt,
    };
    const portrait = buildGeneratedPortrait(context, npc.portrait);
    const updated = await updateNpcPortrait(id, portrait);
    return { npc: updated };
  });
}
