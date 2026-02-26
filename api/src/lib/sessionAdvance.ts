import { randomUUID } from "crypto";
import { defaultLocations, randomSessionLabel } from "./npcGenerator";
import {
  batchUpdateNpcs,
  createTimelineEvent,
  listNpcs,
  prependTimelineEvent,
  SessionUpdateEntry,
  StoredNpc,
} from "./npcStore";

export type SessionUnit = "days" | "weeks" | "months";

export type SessionAdvanceRequest = {
  elapsedAmount: number;
  elapsedUnit: SessionUnit;
  notes?: string;
  targetNpcIds?: string[];
  simulate?: boolean;
};

export type SessionAdvanceSummary = {
  total: number;
  changed: number;
  unchanged: number;
  sessionLabel: string;
  elapsedLabel: string;
  notes?: string;
  simulated: boolean;
};

type SessionSnapshot = Pick<
  StoredNpc,
  "status" | "location" | "relationships" | "lastSeenSession" | "needsFollowUp" | "introducedThisSession"
>;

export type SessionAdvanceChange = {
  npcId: string;
  name: string;
  changedFields: Array<keyof SessionSnapshot>;
  rationale: string;
  before: SessionSnapshot;
  after: SessionSnapshot;
};

export type SessionAdvanceResult = {
  summary: SessionAdvanceSummary;
  changes: SessionAdvanceChange[];
  updatedNpcs?: StoredNpc[];
};

const unitMultipliers: Record<SessionUnit, number> = {
  days: 1,
  weeks: 7,
  months: 30,
};

const pick = <T>(items: readonly T[]): T => {
  const index = Math.floor(Math.random() * items.length);
  return items[index];
};

const createSessionLabel = (notes: string | undefined, elapsedLabel: string) => {
  if (notes) {
    const snippet = notes.split(/[.?!]/)[0]?.trim();
    if (snippet) {
      return `${snippet} · ${elapsedLabel}`;
    }
  }
  return randomSessionLabel();
};

const buildSnapshot = (npc: StoredNpc): SessionSnapshot => ({
  status: npc.status,
  location: npc.location,
  relationships: npc.relationships,
  lastSeenSession: npc.lastSeenSession,
  needsFollowUp: npc.needsFollowUp,
  introducedThisSession: npc.introducedThisSession,
});

const normalizedTargets = (targetIds: string[] | undefined, records: StoredNpc[]) => {
  if (!targetIds?.length) {
    return records;
  }
  const set = new Set(targetIds);
  return records.filter((record) => set.has(record.id));
};

const computeSessionChange = (
  npc: StoredNpc,
  sessionLabel: string,
  elapsedLabel: string,
  elapsedDays: number,
  notes?: string,
): { after: StoredNpc; change: SessionAdvanceChange } => {
  const before = buildSnapshot(npc);
  const changes: Array<keyof SessionSnapshot> = [];
  const updates: Partial<StoredNpc> = {};

  const now = new Date().toISOString();
  const elapsedPhrases: string[] = [`${elapsedLabel} have passed`];

  const overviewLocked = Boolean(npc.lockedSections?.overview);
  const currentSituationLocked = Boolean(npc.lockedSections?.currentSituation);
  const relationshipsLocked = Boolean(npc.lockedSections?.relationships);

  let statusChanged = false;
  let nextStatus = npc.status;
  if (!overviewLocked && npc.status) {
    const statusChance = Math.min(0.55, elapsedDays * 0.04);
    if (Math.random() < statusChance) {
      const alternatives = ["Alive", "Missing", "Dead", "Unknown"].filter(
        (entry) => entry !== npc.status,
      ) as StoredNpc["status"][];
      if (alternatives.length) {
        nextStatus = pick(alternatives);
        if (nextStatus !== npc.status) {
          updates.status = nextStatus;
          statusChanged = true;
          changes.push("status");
          elapsedPhrases.push(`Status now ${nextStatus}`);
        }
      }
    }
  }

  let locationChanged = false;
  let nextLocation = npc.location;
  if (!currentSituationLocked) {
    const locationChance = Math.min(0.7, elapsedDays * 0.08);
    if (Math.random() < locationChance && defaultLocations.length > 0) {
      const pool = defaultLocations.filter((entry) => entry !== npc.location);
      if (pool.length) {
        nextLocation = pick(pool);
        if (nextLocation !== npc.location) {
          updates.location = nextLocation;
          locationChanged = true;
          changes.push("location");
          elapsedPhrases.push(`Moved to ${nextLocation}`);
        }
      }
    }
  }

  if (!relationshipsLocked) {
    const relationshipText = notes
      ? `Mentioned ${notes}.`
      : `Talked about the ${elapsedLabel} ahead.`;
    const nextRelationships = `${npc.relationships ? npc.relationships + " " : ""}${relationshipText}`.trim();
    if (nextRelationships !== npc.relationships) {
      updates.relationships = nextRelationships;
      changes.push("relationships");
      elapsedPhrases.push("Relationships shifted with new context");
    }
  }

  if (!overviewLocked) {
    if (changes.length > 0 && !npc.needsFollowUp) {
      updates.needsFollowUp = true;
      changes.push("needsFollowUp");
      elapsedPhrases.push("Marked for follow-up");
    }

    if (npc.introducedThisSession) {
      updates.introducedThisSession = false;
      if (!changes.includes("introducedThisSession")) {
        changes.push("introducedThisSession");
        elapsedPhrases.push("No longer introduced this session");
      }
    }

    if (sessionLabel !== npc.lastSeenSession) {
      updates.lastSeenSession = sessionLabel;
      changes.push("lastSeenSession");
      elapsedPhrases.push(`Last seen updated to ${sessionLabel}`);
    }
  }

  const summary = changes.length > 0 ? changes.join(", ") : "No change";
  const rationale = `${elapsedPhrases.join(". ")}.$`;
  const sessionEvent = createTimelineEvent(
    "session",
    `Session advance · ${sessionLabel}`,
    rationale,
    {
      fields: changes.map((field) => String(field)),
      sessionLabel,
      elapsed: elapsedLabel,
      timestamp: now,
    },
  );

  const sessionEntry: SessionUpdateEntry = {
    id: randomUUID(),
    sessionLabel,
    timestamp: now,
    elapsed: elapsedLabel,
    summary,
    rationale,
    changedFields: changes,
    notes,
  };

  const afterBase: StoredNpc = {
    ...npc,
    ...updates,
    lastAdvancedAt: now,
    sessionUpdates: [...(npc.sessionUpdates ?? []), sessionEntry],
    updatedAt: now,
  };
  const after = prependTimelineEvent(afterBase, sessionEvent);

  const change: SessionAdvanceChange = {
    npcId: npc.id,
    name: npc.name,
    changedFields: changes,
    rationale,
    before,
    after: buildSnapshot(after),
  };

  return { after, change };
};

export async function advanceSession(
  payload: SessionAdvanceRequest,
): Promise<SessionAdvanceResult> {
  const { elapsedAmount, elapsedUnit, notes, targetNpcIds, simulate } = payload;
  const records = await listNpcs();
  const normalizedNotes = notes?.trim();
  const unitNames: Record<SessionUnit, string> = {
    days: "day",
    weeks: "week",
    months: "month",
  };
  const elapsedLabel = `${elapsedAmount} ${unitNames[elapsedUnit]}${elapsedAmount === 1 ? "" : "s"}`;
  const sessionLabel = createSessionLabel(normalizedNotes, elapsedLabel);
  const elapsedDays = Math.max(1, elapsedAmount * unitMultipliers[elapsedUnit]);

  const targets = normalizedTargets(targetNpcIds, records);
  const plan = targets.map((npc) =>
    computeSessionChange(npc, sessionLabel, elapsedLabel, elapsedDays, normalizedNotes),
  );

  const total = plan.length;
  const changed = plan.filter((entry) => entry.change.changedFields.length > 0).length;
  const summary: SessionAdvanceSummary = {
    total,
    changed,
    unchanged: total - changed,
    sessionLabel,
    elapsedLabel,
    notes: normalizedNotes,
    simulated: Boolean(simulate),
  };

  if (simulate) {
    return {
      summary,
      changes: plan.map((entry) => entry.change),
    };
  }

  const updatedNpcs = await batchUpdateNpcs(plan.map((entry) => entry.after));
  return {
    summary,
    changes: plan.map((entry) => entry.change),
    updatedNpcs,
  };
}
