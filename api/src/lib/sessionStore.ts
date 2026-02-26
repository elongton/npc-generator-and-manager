import { promises as fs } from "fs";
import path from "path";
import { randomUUID } from "crypto";
import { appendTimelineEvent, getNpcById } from "./npcStore";

const dataPath = path.resolve(__dirname, "../../data/sessions.json");

type SessionStoreRecord = SessionRecord;

export type SessionAppearance = {
  npcId: string;
  npcName: string;
  note?: string;
  recordedAt: string;
};

export type SessionRecord = {
  id: string;
  title: string;
  date: string;
  summary?: string;
  createdAt: string;
  updatedAt: string;
  appearances: SessionAppearance[];
};

const ensureStore = async () => {
  await fs.mkdir(path.dirname(dataPath), { recursive: true });
  try {
    await fs.access(dataPath);
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === "ENOENT") {
      await fs.writeFile(dataPath, "[]");
      return;
    }
    throw err;
  }
};

const readStore = async (): Promise<SessionStoreRecord[]> => {
  try {
    const content = await fs.readFile(dataPath, "utf-8");
    return JSON.parse(content) as SessionStoreRecord[];
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === "ENOENT") {
      return [];
    }
    throw err;
  }
};

const writeStore = async (records: SessionStoreRecord[]) => {
  await fs.writeFile(dataPath, JSON.stringify(records, null, 2));
};

const normalizeDate = (value?: string) => {
  if (!value) {
    return new Date().toISOString();
  }
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    return new Date().toISOString();
  }
  return parsed.toISOString();
};

export async function listSessions(): Promise<SessionRecord[]> {
  const records = await readStore();
  return records.sort((a, b) => b.date.localeCompare(a.date));
}

export async function createSessionRecord(payload: {
  title: string;
  date?: string;
  summary?: string;
}): Promise<SessionRecord> {
  await ensureStore();
  const records = await readStore();
  const now = new Date().toISOString();
  const normalizedTitle = payload.title.trim();
  const record: SessionRecord = {
    id: randomUUID(),
    title: normalizedTitle,
    date: normalizeDate(payload.date),
    summary: payload.summary?.trim() || undefined,
    createdAt: now,
    updatedAt: now,
    appearances: [],
  };
  records.unshift(record);
  await writeStore(records);
  return record;
}

export async function addSessionAppearance(sessionId: string, options: { npcId: string; note?: string }) {
  await ensureStore();
  const records = await readStore();
  const index = records.findIndex((record) => record.id === sessionId);
  if (index === -1) {
    throw new Error("Session record not found");
  }
  const npc = await getNpcById(options.npcId);
  if (!npc) {
    throw new Error("NPC not found");
  }
  const now = new Date().toISOString();
  const appearance: SessionAppearance = {
    npcId: npc.id,
    npcName: npc.name,
    note: options.note?.trim() || undefined,
    recordedAt: now,
  };
  const updatedSession: SessionRecord = {
    ...records[index],
    appearances: [...records[index].appearances, appearance],
    updatedAt: now,
  };
  records[index] = updatedSession;
  await writeStore(records);
  const timelineEvent = {
    type: "session" as const,
    title: `Appeared in ${updatedSession.title}`,
    detail: options.note ? `Session note: ${options.note}` : "Marked as appeared",
    sessionLabel: updatedSession.title,
    elapsed: updatedSession.date,
    fields: ["appearance"],
  };
  const updatedNpc = await appendTimelineEvent(npc.id, timelineEvent);
  return { session: updatedSession, npc: updatedNpc };
}

export async function persistSessions(records: SessionRecord[]): Promise<SessionRecord[]> {
  await ensureStore();
  const sorted = [...records].sort((a, b) => b.date.localeCompare(a.date));
  await writeStore(sorted);
  return sorted;
}
