import { promises as fs } from "fs";
import path from "path";
import { randomUUID } from "crypto";
import { NewNpcData } from "./npcGenerator";
import { PortraitRecord } from "./portraitGenerator";

const dataPath = path.resolve(__dirname, "../../data/npcs.json");

export type SessionUpdateEntry = {
  id: string;
  sessionLabel: string;
  timestamp: string;
  elapsed: string;
  summary: string;
  rationale: string;
  changedFields: string[];
  notes?: string;
};

export type TimelineEventType = "created" | "edited" | "session" | "note";

export type TimelineEvent = {
  id: string;
  type: TimelineEventType;
  timestamp: string;
  title: string;
  detail?: string;
  fields?: string[];
  sessionLabel?: string;
  elapsed?: string;
};

export type StoredNpc = NewNpcData & {
  id: string;
  createdAt: string;
  updatedAt: string;
  portrait?: PortraitRecord;
  lockedSections?: Record<string, boolean>;
  lastAdvancedAt?: string;
  sessionUpdates?: SessionUpdateEntry[];
  timeline?: TimelineEvent[];
};

export const createTimelineEvent = (
  type: TimelineEventType,
  title: string,
  detail?: string,
  options?: Pick<TimelineEvent, "fields" | "sessionLabel" | "elapsed"> & { timestamp?: string },
) => ({
  id: randomUUID(),
  type,
  title,
  detail,
  fields: options?.fields,
  sessionLabel: options?.sessionLabel,
  elapsed: options?.elapsed,
  timestamp: options?.timestamp ?? new Date().toISOString(),
});

export const prependTimelineEvent = (npc: StoredNpc, event: TimelineEvent): StoredNpc => ({
  ...npc,
  timeline: [event, ...(npc.timeline ?? [])],
});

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

const readStore = async (): Promise<StoredNpc[]> => {
  try {
    const content = await fs.readFile(dataPath, "utf-8");
    return JSON.parse(content) as StoredNpc[];
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === "ENOENT") {
      return [];
    }
    throw err;
  }
};

const writeStore = async (records: StoredNpc[]) => {
  await fs.writeFile(dataPath, JSON.stringify(records, null, 2));
};

export async function listNpcs(): Promise<StoredNpc[]> {
  const records = await readStore();
  return records.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function getNpcById(id: string): Promise<StoredNpc | undefined> {
  const records = await readStore();
  return records.find((record) => record.id === id);
}

export async function updateNpcPortrait(id: string, portrait: PortraitRecord): Promise<StoredNpc> {
  await ensureStore();
  const records = await readStore();
  const index = records.findIndex((record) => record.id === id);
  if (index === -1) {
    throw new Error(`NPC not found: ${id}`);
  }
  const now = new Date().toISOString();
  const updated: StoredNpc = {
    ...records[index],
    portrait,
    updatedAt: now,
  };
  records[index] = updated;
  await writeStore(records);
  return updated;
}

export async function updateNpc(id: string, patch: Partial<StoredNpc>): Promise<StoredNpc> {
  await ensureStore();
  const records = await readStore();
  const index = records.findIndex((record) => record.id === id);
  if (index === -1) {
    throw new Error(`NPC not found: ${id}`);
  }
  const now = new Date().toISOString();
  const { lockedSections, timeline: __timeline, id: _, createdAt: __, ...rest } = patch;
  const mergedLocks = lockedSections
    ? { ...(records[index].lockedSections ?? {}), ...lockedSections }
    : records[index].lockedSections;
  const updated: StoredNpc = {
    ...records[index],
    ...rest,
    lockedSections: mergedLocks,
    updatedAt: now,
  };
  const prevRecord = records[index] as Record<string, unknown>;
  const patchEntries = rest as Record<string, unknown>;
  const changedFields = Object.keys(patchEntries).filter((key) => prevRecord[key] !== patchEntries[key]);
  const finalRecord =
    changedFields.length > 0
      ? prependTimelineEvent(
          updated,
          createTimelineEvent(
            "edited",
            "Manual edits saved",
            `Updated: ${changedFields.join(", ")}`,
            { fields: changedFields.map((field) => String(field)), timestamp: now },
          ),
        )
      : updated;
  records[index] = finalRecord;
  await writeStore(records);
  return finalRecord;
}

export async function appendNpc(npc: NewNpcData): Promise<StoredNpc> {
  await ensureStore();
  const records = await readStore();
  const now = new Date().toISOString();
  const creationDetail = npc.prompt
    ? `Guided prompt recorded: ${npc.prompt}`
    : "Fully generated NPC with no guiding prompt.";
  const creationEvent = createTimelineEvent(
    "created",
    npc.prompt ? "Guided NPC created" : "NPC created",
    creationDetail,
    { timestamp: now },
  );
  const record: StoredNpc = {
    id: randomUUID(),
    createdAt: now,
    updatedAt: now,
    lockedSections: npc.lockedSections ?? {},
    lastAdvancedAt: now,
    sessionUpdates: [],
    timeline: [creationEvent],
    ...npc,
  };
  records.unshift(record);
  await writeStore(records);
  return record;
}

export async function appendTimelineEvent(
  id: string,
  event: Omit<TimelineEvent, "id" | "timestamp">,
): Promise<StoredNpc> {
  await ensureStore();
  const records = await readStore();
  const index = records.findIndex((record) => record.id === id);
  if (index === -1) {
    throw new Error(`NPC not found: ${id}`);
  }
  const now = new Date().toISOString();
  const newEvent = createTimelineEvent(event.type, event.title, event.detail, {
    fields: event.fields,
    sessionLabel: event.sessionLabel,
    elapsed: event.elapsed,
    timestamp: now,
  });
  const updatedBase = prependTimelineEvent(records[index], newEvent);
  const updated: StoredNpc = { ...updatedBase, updatedAt: now };
  records[index] = updated;
  await writeStore(records);
  return updated;
}

export async function batchUpdateNpcs(updatedNpcs: StoredNpc[]): Promise<StoredNpc[]> {
  await ensureStore();
  const records = await readStore();
  const updateMap = new Map(updatedNpcs.map((npc) => [npc.id, npc]));
  const next = records.map((record) => updateMap.get(record.id) ?? record);
  await writeStore(next);
  return next;
}

export async function persistNpcs(records: StoredNpc[]): Promise<StoredNpc[]> {
  await ensureStore();
  const sorted = [...records].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  await writeStore(sorted);
  return sorted;
}
