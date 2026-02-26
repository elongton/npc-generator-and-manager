import { StoredNpc, listNpcs, persistNpcs } from "./npcStore";
import { listSessions, persistSessions, SessionRecord } from "./sessionStore";

const EXPORT_VERSION = 1;

const dedupeById = <T extends { id: string }>(records: T[]): T[] => {
  const map = new Map<string, T>();
  for (const record of records) {
    map.set(record.id, record);
  }
  return Array.from(map.values());
};

export type DataExportPayload = {
  exportedAt: string;
  version: number;
  npcs: StoredNpc[];
  sessions: SessionRecord[];
};

export type DataImportPayload = {
  version?: number;
  npcs: StoredNpc[];
  sessions: SessionRecord[];
};

export async function exportData(): Promise<DataExportPayload> {
  const [npcs, sessions] = await Promise.all([listNpcs(), listSessions()]);
  return {
    exportedAt: new Date().toISOString(),
    version: EXPORT_VERSION,
    npcs,
    sessions,
  };
}

export async function importData(payload: DataImportPayload): Promise<DataExportPayload> {
  if (!Array.isArray(payload.npcs) || !Array.isArray(payload.sessions)) {
    throw new Error("Payload must include npcs and sessions arrays");
  }
  const uniqueNpcs = dedupeById(payload.npcs);
  const uniqueSessions = dedupeById(payload.sessions);
  await Promise.all([persistNpcs(uniqueNpcs), persistSessions(uniqueSessions)]);
  return exportData();
}
