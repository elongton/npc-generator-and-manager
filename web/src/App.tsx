import { ChangeEvent, useEffect, useMemo, useRef, useState } from "react";

type GuidedTone = "comic" | "serious";
type GuidedSetting = "city" | "wilderness";
type GuidedDangerLevel = "low" | "medium" | "high";
type GenerationMode = "fully_generated" | "guided";

type GuidedNpcOptions = {
  prompt: string;
  tone?: GuidedTone;
  setting?: GuidedSetting;
  dangerLevel?: GuidedDangerLevel;
};

type PortraitStatus = "pending" | "ready" | "error";
type PortraitSource = "placeholder" | "generated";

type PortraitRecord = {
  status: PortraitStatus;
  source: PortraitSource;
  placeholderUrl: string;
  url?: string;
  seed: string;
  requestedAt: string;
  lastUpdatedAt: string;
  appearanceHint?: string;
  promptSnippet?: string;
};

type SessionUpdateEntry = {
  id: string;
  sessionLabel: string;
  timestamp: string;
  elapsed: string;
  summary: string;
  rationale: string;
  changedFields: string[];
  notes?: string;
};

type TimelineEventType = "created" | "edited" | "session" | "note";

type TimelineEventRecord = {
  id: string;
  type: TimelineEventType;
  timestamp: string;
  title: string;
  detail?: string;
  fields?: string[];
  sessionLabel?: string;
  elapsed?: string;
};

type SessionUnit = "days" | "weeks" | "months";

type SectionKey =
  | "overview"
  | "appearance"
  | "personality"
  | "currentSituation"
  | "relationships"
  | "hooks"
  | "notes";

type SectionFieldDefinition = {
  key: keyof NpcRecord;
  label: string;
  type: "text" | "textarea" | "select" | "checkbox" | "readonly";
  options?: string[];
  format?: (value?: string | boolean) => string;
};

type SectionSchema = {
  key: SectionKey;
  title: string;
  fields: SectionFieldDefinition[];
};

const toneOptions: Array<{ label: string; value: GuidedTone }> = [
  { label: "Comic", value: "comic" },
  { label: "Serious", value: "serious" },
];

const settingOptions: Array<{ label: string; value: GuidedSetting }> = [
  { label: "City", value: "city" },
  { label: "Wilderness", value: "wilderness" },
];

const dangerOptions: Array<{ label: string; value: GuidedDangerLevel }> = [
  { label: "Low", value: "low" },
  { label: "Medium", value: "medium" },
  { label: "High", value: "high" },
];

const sessionUnitOptions: Array<{ label: string; value: SessionUnit }> = [
  { label: "Days", value: "days" },
  { label: "Weeks", value: "weeks" },
  { label: "Months", value: "months" },
];

const buildGuidedPayload = (
  prompt: string,
  tone: GuidedTone | "",
  setting: GuidedSetting | "",
  dangerLevel: GuidedDangerLevel | "",
): GuidedNpcOptions => {
  const payload: GuidedNpcOptions = { prompt: prompt.trim() };
  if (tone) payload.tone = tone;
  if (setting) payload.setting = setting;
  if (dangerLevel) payload.dangerLevel = dangerLevel;
  return payload;
};

const statusOptions = ["Alive", "Missing", "Dead", "Unknown"];
type NpcStatus = (typeof statusOptions)[number];

type NpcRecord = {
  id: string;
  createdAt: string;
  updatedAt: string;
  name: string;
  pronouns?: string;
  ancestry?: string;
  ageRange?: string;
  appearance?: string;
  notableTraits?: string;
  voice?: string;
  background?: string;
  motivations?: string;
  favoritePhrase?: string;
  immediateGoal?: string;
  pressurePoint?: string;
  location?: string;
  faction?: string;
  relationships?: string;
  secrets?: string;
  howToRoleplay?: string;
  prompt?: string;
  tone?: GuidedTone;
  setting?: GuidedSetting;
  dangerLevel?: GuidedDangerLevel;
  generationMode?: GenerationMode;
  role?: string;
  status?: NpcStatus;
  lastSeenSession?: string;
  hook?: string;
  introducedThisSession?: boolean;
  needsFollowUp?: boolean;
  portrait?: PortraitRecord;
  lockedSections?: Partial<Record<SectionKey, boolean>>;
  lastAdvancedAt?: string;
  sessionUpdates?: SessionUpdateEntry[];
  timeline?: TimelineEventRecord[];
};

type SessionSnapshot = Pick<
  NpcRecord,
  "status" | "location" | "relationships" | "lastSeenSession" | "needsFollowUp" | "introducedThisSession"
>;

type SessionAdvanceChange = {
  npcId: string;
  name: string;
  changedFields: Array<keyof SessionSnapshot>;
  rationale: string;
  before: SessionSnapshot;
  after: SessionSnapshot;
};

type SessionAdvanceSummary = {
  total: number;
  changed: number;
  unchanged: number;
  sessionLabel: string;
  elapsedLabel: string;
  notes?: string;
  simulated: boolean;
};

type SessionAdvanceResult = {
  summary: SessionAdvanceSummary;
  changes: SessionAdvanceChange[];
  updatedNpcs?: NpcRecord[];
};

type SessionAdvanceRequest = {
  elapsedAmount: number;
  elapsedUnit: SessionUnit;
  notes?: string;
  targetNpcIds?: string[];
  simulate?: boolean;
};

type SessionAppearanceRecord = {
  npcId: string;
  npcName: string;
  note?: string;
  recordedAt: string;
};

type SessionRecord = {
  id: string;
  title: string;
  date: string;
  summary?: string;
  createdAt: string;
  updatedAt: string;
  appearances: SessionAppearanceRecord[];
};

type DataExportPayload = {
  exportedAt: string;
  version: number;
  npcs: NpcRecord[];
  sessions: SessionRecord[];
};

type DataImportPayload = {
  version?: number;
  npcs: NpcRecord[];
  sessions: SessionRecord[];
};

type TableFilters = {
  introducedThisSession: boolean;
  needsFollowUp: boolean;
  location: string;
  faction: string;
  status: NpcStatus | "";
};

const defaultFilters: TableFilters = {
  introducedThisSession: false,
  needsFollowUp: false,
  location: "",
  faction: "",
  status: "",
};

const statusAccent: Record<NpcStatus, string> = {
  Alive: "#7ee1a7",
  Missing: "#f6c875",
  Dead: "#ff8d8d",
  Unknown: "#c5c5c5",
};

const timelineTypeLabels: Record<TimelineEventType, string> = {
  created: "Created",
  edited: "Edit",
  session: "Session",
  note: "Note",
};

const timelineTypeColors: Record<TimelineEventType, string> = {
  created: "#7ee1a7",
  edited: "#f6c875",
  session: "#4eadff",
  note: "#ff9c80",
};

const truncate = (value: string | undefined, length = 60) =>
  value && value.length > length ? `${value.slice(0, length).trim()}...` : value;

const formatBoolean = (value?: boolean) => (value === undefined ? "Unknown" : value ? "Yes" : "No");

const formatTimestamp = (value?: string) =>
  value ? new Date(value).toLocaleString() : "Unknown";

const formatSessionDate = (value?: string) =>
  value ? new Date(value).toLocaleDateString() : "Unknown";

const formatGuidedOption = (value?: string) =>
  value ? `${value.charAt(0).toUpperCase()}${value.slice(1)}` : "Any";

const formatGenerationMode = (mode?: GenerationMode) => {
  if (!mode) return "Unknown";
  return mode === "guided" ? "Guided" : "Fully generated";
};

const formatSessionValue = (value?: string | boolean) => {
  if (typeof value === "boolean") {
    return formatBoolean(value);
  }
  return value ?? "Unknown";
};

const buildQuickRoleplayBlurb = (npc: NpcRecord) =>
  [
    `Voice/mannerisms: ${npc.voice ?? "Unknown"}`,
    `Favorite phrase: ${npc.favoritePhrase ?? "Unknown"}`,
    `Immediate goal: ${npc.immediateGoal ?? "Unknown"}`,
    `Pressure point: ${npc.pressurePoint ?? "Unknown"}`,
  ].join("\n");

const buildFullNpcSummary = (npc: NpcRecord) =>
  [
    `Name: ${npc.name}`,
    `Pronouns: ${npc.pronouns ?? "Unknown"}`,
    `Role: ${npc.role ?? "Unknown"}`,
    `Status: ${npc.status ?? "Unknown"}`,
    `Location: ${npc.location ?? "Unknown"}`,
    `Faction: ${npc.faction ?? "Unknown"}`,
    `Hook: ${npc.hook ?? "Unknown"}`,
    `Appearance: ${npc.appearance ?? "Unknown"}`,
    `Traits: ${npc.notableTraits ?? "Unknown"}`,
    `Voice/mannerisms: ${npc.voice ?? "Unknown"}`,
    `Favorite phrase: ${npc.favoritePhrase ?? "Unknown"}`,
    `Immediate goal: ${npc.immediateGoal ?? "Unknown"}`,
    `Pressure point: ${npc.pressurePoint ?? "Unknown"}`,
    `Background: ${npc.background ?? "Unknown"}`,
    `Motivation: ${npc.motivations ?? "Unknown"}`,
    `Relationships: ${npc.relationships ?? "Unknown"}`,
    `Secrets: ${npc.secrets ?? "Unknown"}`,
    `Quick roleplay tip: ${npc.howToRoleplay ?? "Unknown"}`,
  ].join("\n");

type ValidationIssue = {
  id: string;
  title: string;
  detail: string;
  quickFixLabel: string;
  quickFixPatch: Partial<NpcRecord>;
};

const statusHintPattern = /Status now (Alive|Missing|Dead|Unknown)/;

const extractLastStatusChange = (npc: NpcRecord) => {
  const entries = npc.sessionUpdates ?? [];
  for (let index = entries.length - 1; index >= 0; index -= 1) {
    const match = entries[index].rationale.match(statusHintPattern);
    if (match) {
      return {
        status: match[1] as NpcStatus,
        entry: entries[index],
      };
    }
  }
  return null;
};

const parseAgeFromLabel = (label?: string) => {
  if (!label) return null;
  const match = label.match(/(\d{1,3})/);
  if (!match) return null;
  const parsed = Number(match[1]);
  return Number.isNaN(parsed) ? null : parsed;
};

const computeValidationIssues = (npc: NpcRecord): ValidationIssue[] => {
  const issues: ValidationIssue[] = [];

  if (!npc.name?.trim()) {
    issues.push({
      id: "missing-name",
      title: "NPC missing a name",
      detail: "Every NPC should have a name so you can call them out during play.",
      quickFixLabel: "Set placeholder name",
      quickFixPatch: { name: "Unnamed NPC" },
    });
  }

  const ageValue = parseAgeFromLabel(npc.ageRange);
  if (ageValue !== null && (ageValue < 12 || ageValue > 120)) {
    issues.push({
      id: "impossible-age",
      title: "Suspicious age range",
      detail: "The recorded age looks out of bounds and could cause inconsistencies.",
      quickFixLabel: "Reset age to unknown",
      quickFixPatch: { ageRange: "Unknown age (verify later)" },
    });
  }

  const lastStatusChange = extractLastStatusChange(npc);
  if (lastStatusChange) {
    const recordedStatus = lastStatusChange.status;
    const currentStatus = npc.status ?? "Unknown";
    if (recordedStatus !== currentStatus) {
      const label =
        lastStatusChange.entry.sessionLabel ?? formatTimestamp(lastStatusChange.entry.timestamp);
      issues.push({
        id: "status-mismatch",
        title: "Status disagrees with the latest session log",
        detail: `Session "${label}" recorded the NPC as ${recordedStatus}, but the current status is ${currentStatus}.`,
        quickFixLabel: `Mark status as ${recordedStatus}`,
        quickFixPatch: { status: recordedStatus },
      });
    }
  }

  return issues;
};

const detailSectionSchema: SectionSchema[] = [
  {
    key: "overview",
    title: "Overview",
    fields: [
      {
        key: "generationMode",
        label: "Generation mode",
        type: "readonly",
        format: (value) => formatGenerationMode(value as GenerationMode | undefined),
      },
      {
        key: "tone",
        label: "Tone",
        type: "readonly",
        format: (value) => formatGuidedOption(value as string | undefined),
      },
      {
        key: "setting",
        label: "Setting",
        type: "readonly",
        format: (value) => formatGuidedOption(value as string | undefined),
      },
      {
        key: "dangerLevel",
        label: "Danger level",
        type: "readonly",
        format: (value) => formatGuidedOption(value as string | undefined),
      },
      { key: "status", label: "Status", type: "select", options: statusOptions },
      { key: "role", label: "Role", type: "text" },
      { key: "pronouns", label: "Pronouns", type: "text" },
      { key: "lastSeenSession", label: "Last seen session", type: "text" },
      { key: "introducedThisSession", label: "Introduced this session", type: "checkbox" },
      { key: "needsFollowUp", label: "Needs follow-up", type: "checkbox" },
      {
        key: "createdAt",
        label: "Created",
        type: "readonly",
        format: (value) => formatTimestamp(value as string | undefined),
      },
      {
        key: "updatedAt",
        label: "Last updated",
        type: "readonly",
        format: (value) => formatTimestamp(value as string | undefined),
      },
      {
        key: "lastAdvancedAt",
        label: "Last advanced",
        type: "readonly",
        format: (value) => formatTimestamp(value as string | undefined),
      },
    ],
  },
  {
    key: "appearance",
    title: "Appearance",
    fields: [
      { key: "appearance", label: "Appearance summary", type: "textarea" },
      { key: "notableTraits", label: "Notable traits", type: "textarea" },
      { key: "ageRange", label: "Age range", type: "text" },
      { key: "ancestry", label: "Ancestry / species", type: "text" },
    ],
  },
  {
    key: "personality",
    title: "Personality",
    fields: [
      { key: "voice", label: "Voice / mannerisms", type: "textarea" },
      { key: "motivations", label: "Motivations", type: "textarea" },
      { key: "favoritePhrase", label: "Favorite phrase", type: "text" },
      { key: "immediateGoal", label: "Immediate goal", type: "textarea" },
      { key: "pressurePoint", label: "Pressure point", type: "textarea" },
    ],
  },
  {
    key: "currentSituation",
    title: "Current situation",
    fields: [
      { key: "location", label: "Location", type: "text" },
      { key: "faction", label: "Faction", type: "text" },
    ],
  },
  {
    key: "relationships",
    title: "Relationships / lineage",
    fields: [{ key: "relationships", label: "Relationships / lineage", type: "textarea" }],
  },
  {
    key: "hooks",
    title: "Hooks & secrets",
    fields: [
      { key: "hook", label: "Hook", type: "textarea" },
      { key: "secrets", label: "Secrets", type: "textarea" },
    ],
  },
  {
    key: "notes",
    title: "Notes & guidance",
    fields: [
      { key: "howToRoleplay", label: "How to roleplay", type: "textarea" },
      { key: "prompt", label: "Guided prompt", type: "textarea" },
    ],
  },
];
const baseApi = import.meta.env.VITE_API_BASE ?? "http://localhost:3000";

const NPC_CACHE_KEY = "npc-manager:npcs-cache";
const SESSION_CACHE_KEY = "npc-manager:sessions-cache";

const getLocalStorage = () => {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
};

const loadCache = <T,>(key: string): T[] => {
  const storage = getLocalStorage();
  if (!storage) return [];
  const raw = storage.getItem(key);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) return parsed;
  } catch {
    // Ignore corrupted cache
  }
  return [];
};

const persistCache = <T,>(key: string, value: T[]) => {
  const storage = getLocalStorage();
  if (!storage) return;
  try {
    storage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore quota or serialization failures
  }
};

const loadCachedNpcs = () => loadCache<NpcRecord>(NPC_CACHE_KEY);
const persistNpcCache = (records: NpcRecord[]) => persistCache<NpcRecord>(NPC_CACHE_KEY, records);
const loadCachedSessions = () => loadCache<SessionRecord>(SESSION_CACHE_KEY);
const persistSessionCache = (records: SessionRecord[]) =>
  persistCache<SessionRecord>(SESSION_CACHE_KEY, records);

const isBrowserOffline = () => typeof navigator !== "undefined" && !navigator.onLine;

export default function App() {
  const [npcs, setNpcs] = useState<NpcRecord[]>([]);
  const [status, setStatus] = useState<"idle" | "loading" | "error">("idle");
  const [lastGenerated, setLastGenerated] = useState<NpcRecord | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [guidedPrompt, setGuidedPrompt] = useState("");
  const [guidedTone, setGuidedTone] = useState<GuidedTone | "">("");
  const [guidedSetting, setGuidedSetting] = useState<GuidedSetting | "">("");
  const [guidedDanger, setGuidedDanger] = useState<GuidedDangerLevel | "">("");
  const [lastGuidedOptions, setLastGuidedOptions] = useState<GuidedNpcOptions | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [filters, setFilters] = useState<TableFilters>(defaultFilters);
  const [selectedNpc, setSelectedNpc] = useState<NpcRecord | null>(null);
  const [draftNpc, setDraftNpc] = useState<NpcRecord | null>(null);
  const [copyNotice, setCopyNotice] = useState<string | null>(null);
  const copyNoticeTimeout = useRef<number | null>(null);
  const [noteText, setNoteText] = useState("");
  const [noteSubmitting, setNoteSubmitting] = useState(false);
  const [noteStatus, setNoteStatus] = useState<string | null>(null);
  const [noteStatusType, setNoteStatusType] = useState<"success" | "error" | null>(null);
  const noteStatusTimeout = useRef<number | null>(null);
  const backupInputRef = useRef<HTMLInputElement | null>(null);
  const [portraitLoadingId, setPortraitLoadingId] = useState<string | null>(null);
  const [portraitError, setPortraitError] = useState<string | null>(null);
  const [portraitErrorId, setPortraitErrorId] = useState<string | null>(null);
  const [sessionAmount, setSessionAmount] = useState(1);
  const [sessionUnit, setSessionUnit] = useState<SessionUnit>("days");
  const [sessionNotes, setSessionNotes] = useState("");
  const [sessionTargets, setSessionTargets] = useState<string[]>([]);
  const [sessionPreview, setSessionPreview] = useState<SessionAdvanceResult | null>(null);
  const [sessionError, setSessionError] = useState<string | null>(null);
  const [sessionPreviewing, setSessionPreviewing] = useState(false);
  const [sessionApplying, setSessionApplying] = useState(false);
  const [sessions, setSessions] = useState<SessionRecord[]>([]);
  const [sessionsLoading, setSessionsLoading] = useState(false);
  const [sessionsError, setSessionsError] = useState<string | null>(null);
  const [sessionCreationTitle, setSessionCreationTitle] = useState("");
  const [sessionCreationDate, setSessionCreationDate] = useState("");
  const [sessionCreationSummary, setSessionCreationSummary] = useState("");
  const [sessionCreationBusy, setSessionCreationBusy] = useState(false);
  const [sessionCreationError, setSessionCreationError] = useState<string | null>(null);
  const [appearanceSessionId, setAppearanceSessionId] = useState("");
  const [appearanceNpcId, setAppearanceNpcId] = useState("");
  const [appearanceNote, setAppearanceNote] = useState("");
  const [appearanceBusy, setAppearanceBusy] = useState(false);
  const [appearanceMessage, setAppearanceMessage] = useState<string | null>(null);
  const [appearanceMessageType, setAppearanceMessageType] = useState<"success" | "error" | null>(
    null,
  );
  const [backupMessage, setBackupMessage] = useState<string | null>(null);
  const [backupMessageType, setBackupMessageType] = useState<"success" | "error" | null>(null);
  const [exportingBackup, setExportingBackup] = useState(false);
  const [importingBackup, setImportingBackup] = useState(false);
  const [fixingIssueId, setFixingIssueId] = useState<string | null>(null);
  const [isOffline, setIsOffline] = useState(() => {
    if (typeof navigator === "undefined") return false;
    return !navigator.onLine;
  });
  const reloadRef = useRef<() => Promise<void>>(async () => Promise.resolve());

  const commitNpcList = (list: NpcRecord[], maintainSelection = true) => {
    const sorted = [...list].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    setNpcs(sorted);
    persistNpcCache(sorted);
    if (maintainSelection) {
      setSelectedNpc((prev) => (prev ? sorted.find((npc) => npc.id === prev.id) ?? null : null));
    }
    return sorted;
  };

  const commitSessionList = (list: SessionRecord[]) => {
    setSessions(list);
    persistSessionCache(list);
  };

  const loadOfflineCache = () => {
    const cachedNpcs = loadCachedNpcs();
    if (cachedNpcs.length) {
      commitNpcList(cachedNpcs, false);
    }
    const cachedSessions = loadCachedSessions();
    if (cachedSessions.length) {
      commitSessionList(cachedSessions);
    }
  };

  const reload = async () => {
    try {
      setError(null);
      setStatus("loading");
      const response = await fetch(`${baseApi}/npcs`);
      if (!response.ok) throw new Error("Unable to load NPCs");
      const payload: NpcRecord[] = await response.json();
      commitNpcList(payload);
      setStatus("idle");
      setIsOffline(false);
      await loadSessions();
    } catch (err) {
      const offline = isBrowserOffline();
      setIsOffline(offline);
      if (offline) {
        setStatus("idle");
        setError("Offline: showing cached NPCs");
        return;
      }
      setStatus("error");
      setError(err instanceof Error ? err.message : "Unknown error");
    }
  };
  reloadRef.current = reload;

  const loadSessions = async () => {
    setSessionsLoading(true);
    setSessionsError(null);
    try {
      const response = await fetch(`${baseApi}/sessions`);
      if (!response.ok) {
        throw new Error("Unable to load session records");
      }
      const payload: SessionRecord[] = await response.json();
      commitSessionList(payload);
      setIsOffline(false);
    } catch (err) {
      const offline = isBrowserOffline();
      setIsOffline(offline);
      setSessionsError(
        offline ? "Offline: showing cached sessions" : err instanceof Error ? err.message : "Unknown error",
      );
    } finally {
      setSessionsLoading(false);
    }
  };

  const handleCreateSessionRecord = async () => {
    if (isOffline) {
      setSessionCreationError("Offline: connect to create sessions");
      return;
    }
    const trimmedTitle = sessionCreationTitle.trim();
    if (!trimmedTitle) {
      setSessionCreationError("Title is required");
      return;
    }
    setSessionCreationBusy(true);
    setSessionCreationError(null);
    try {
      const response = await fetch(`${baseApi}/sessions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: trimmedTitle,
          date: sessionCreationDate || undefined,
          summary: sessionCreationSummary.trim() || undefined,
        }),
      });
      if (!response.ok) {
        throw new Error("Unable to save session record");
      }
      const payload: { session: SessionRecord } = await response.json();
      setSessionCreationTitle("");
      setSessionCreationDate("");
      setSessionCreationSummary("");
      setAppearanceSessionId(payload.session.id);
      await loadSessions();
    } catch (err) {
      setSessionCreationError(err instanceof Error ? err.message : "Unable to save session");
    } finally {
      setSessionCreationBusy(false);
    }
  };

  const handleSelectNpcFromAppearance = (npcId: string) => {
    const npc = npcs.find((entry) => entry.id === npcId);
    if (npc) {
      setSelectedNpc(npc);
    }
  };

  const handleMarkAppearance = async () => {
    if (isOffline) {
      setAppearanceMessage("Offline: connect to record appearances");
      setAppearanceMessageType("error");
      return;
    }
    if (!appearanceSessionId) {
      setAppearanceMessage("Select a session");
      setAppearanceMessageType("error");
      return;
    }
    if (!appearanceNpcId) {
      setAppearanceMessage("Select an NPC");
      setAppearanceMessageType("error");
      return;
    }
    setAppearanceBusy(true);
    setAppearanceMessage(null);
    setAppearanceMessageType(null);
    try {
      const response = await fetch(`${baseApi}/sessions/${appearanceSessionId}/appearances`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          npcId: appearanceNpcId,
          note: appearanceNote.trim() || undefined,
        }),
      });
      if (!response.ok) {
        throw new Error("Unable to record appearance");
      }
      const payload: { session: SessionRecord; npc: NpcRecord } = await response.json();
      setAppearanceMessage("Appearance recorded");
      setAppearanceMessageType("success");
      setAppearanceNote("");
      upsertNpc(payload.npc);
      await loadSessions();
    } catch (err) {
      setAppearanceMessage(err instanceof Error ? err.message : "Unable to record appearance");
      setAppearanceMessageType("error");
    } finally {
      setAppearanceBusy(false);
    }
  };

  const handleExportData = async () => {
    if (isOffline) {
      setBackupMessage("Offline: connect to export the dataset");
      setBackupMessageType("error");
      return;
    }
    setBackupMessage(null);
    setBackupMessageType(null);
    setExportingBackup(true);
    try {
      const response = await fetch(`${baseApi}/data/export`);
      if (!response.ok) {
        throw new Error("Unable to export dataset");
      }
      const payload: DataExportPayload = await response.json();
      const json = JSON.stringify(payload, null, 2);
      const blob = new Blob([json], { type: "application/json" });
      const filename = `npc-backup-${payload.exportedAt.replace(/[:]/g, "-")}.json`;
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = filename;
      anchor.click();
      URL.revokeObjectURL(url);
      setBackupMessage("Export ready; download should start shortly.");
      setBackupMessageType("success");
    } catch (err) {
      setBackupMessage(err instanceof Error ? err.message : "Unable to export dataset");
      setBackupMessageType("error");
    } finally {
      setExportingBackup(false);
    }
  };

  const handleImportData = async (event: ChangeEvent<HTMLInputElement>) => {
    if (isOffline) {
      setBackupMessage("Offline: connect to import a backup");
      setBackupMessageType("error");
      return;
    }
    const file = event.target.files?.[0];
    if (!file) return;
    setImportingBackup(true);
    setBackupMessage(null);
    setBackupMessageType(null);
    try {
      const text = await file.text();
      const payload = JSON.parse(text) as DataImportPayload;
      const response = await fetch(`${baseApi}/data/import`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!response.ok) {
        throw new Error("Unable to import dataset");
      }
      await reload();
      setBackupMessage("Import complete; roster refreshed.");
      setBackupMessageType("success");
    } catch (err) {
      setBackupMessage(err instanceof Error ? err.message : "Unable to import dataset");
      setBackupMessageType("error");
    } finally {
      setImportingBackup(false);
      if (backupInputRef.current) {
        backupInputRef.current.value = "";
      }
    }
  };

  const upsertNpc = (record: NpcRecord) => {
    setNpcs((prev) => {
      const index = prev.findIndex((entry) => entry.id === record.id);
      const next = index === -1 ? [record, ...prev] : [...prev];
      if (index !== -1) {
        next[index] = record;
      }
      persistNpcCache(next);
      return next;
    });
    setSelectedNpc((prev) => (prev?.id === record.id ? record : prev));
  };

  const applyNpcList = (list: NpcRecord[]) => {
    commitNpcList(list);
  };

  const requestPortraitUpdate = async (npcId: string) => {
    if (isOffline) {
      setPortraitError("Offline: connect to regenerate portraits");
      setPortraitErrorId(npcId);
      return;
    }
    setPortraitError(null);
    setPortraitErrorId(null);
    setPortraitLoadingId(npcId);
    try {
      const response = await fetch(`${baseApi}/npcs/${npcId}/portrait`, {
        method: "POST",
      });
      if (!response.ok) throw new Error("Unable to generate portrait");
      const payload: { npc: NpcRecord } = await response.json();
      upsertNpc(payload.npc);
    } catch (err) {
      setPortraitError(err instanceof Error ? err.message : "Unknown error");
      setPortraitErrorId(npcId);
    } finally {
      setPortraitLoadingId((prev) => (prev === npcId ? null : prev));
    }
  };

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => {
    loadOfflineCache();
    void reload();
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const handleOnline = () => {
      setIsOffline(false);
      void reloadRef.current();
    };
    const handleOffline = () => {
      setIsOffline(true);
    };
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  useEffect(() => {
    if (!selectedNpc) {
      setDraftNpc(null);
      return;
    }
    setDraftNpc({
      ...selectedNpc,
      lockedSections: selectedNpc.lockedSections ? { ...selectedNpc.lockedSections } : {},
    });
  }, [selectedNpc]);

  useEffect(() => {
    setSessionTargets((prev) => prev.filter((id) => npcs.some((npc) => npc.id === id)));
  }, [npcs]);

  useEffect(() => {
    if (selectedNpc) {
      setAppearanceNpcId(selectedNpc.id);
    }
  }, [selectedNpc]);

  useEffect(() => {
    if (!appearanceNpcId && npcs.length > 0) {
      setAppearanceNpcId(npcs[0].id);
    }
  }, [appearanceNpcId, npcs]);

  useEffect(() => {
    if (!appearanceSessionId && sessions.length > 0) {
      setAppearanceSessionId(sessions[0].id);
    }
  }, [appearanceSessionId, sessions]);

  const handleGenerate = async () => {
    if (isOffline) {
      setError("Offline: connect to generate NPCs");
      return;
    }
    try {
      setError(null);
      setStatus("loading");
      const response = await fetch(`${baseApi}/npcs/generate`, {
        method: "POST"
      });
      if (!response.ok) throw new Error("Unable to generate NPC");
      const payload: { npc: NpcRecord } = await response.json();
      const created = payload.npc;
      setLastGenerated(created);
      upsertNpc(created);
      setStatus("idle");
      void requestPortraitUpdate(created.id);
    } catch (err) {
      setStatus("error");
      setError(err instanceof Error ? err.message : "Unknown error");
    }
  };

  const sendGuidedGenerate = async (options: GuidedNpcOptions) => {
    if (isOffline) {
      setError("Offline: connect to generate NPCs");
      return;
    }
    try {
      setError(null);
      setStatus("loading");
      const response = await fetch(`${baseApi}/npcs/generate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(options),
      });
      if (!response.ok) throw new Error("Unable to generate NPC");
      const payload: { npc: NpcRecord } = await response.json();
      const created = payload.npc;
      setLastGenerated(created);
      upsertNpc(created);
      setStatus("idle");
      setLastGuidedOptions(options);
      void requestPortraitUpdate(created.id);
      setGuidedPrompt(options.prompt);
      setGuidedTone(options.tone ?? "");
      setGuidedSetting(options.setting ?? "");
      setGuidedDanger(options.dangerLevel ?? "");
    } catch (err) {
      setStatus("error");
      setError(err instanceof Error ? err.message : "Unknown error");
    }
  };

  const handleGuidedGenerate = async () => {
    const trimmedPrompt = guidedPrompt.trim();
    if (!trimmedPrompt) return;
    const options = buildGuidedPayload(trimmedPrompt, guidedTone, guidedSetting, guidedDanger);
    await sendGuidedGenerate(options);
  };

  const handleGuidedRegenerate = async () => {
    if (!lastGuidedOptions) return;
    await sendGuidedGenerate(lastGuidedOptions);
  };

  const buildSessionPayload = (simulate: boolean): SessionAdvanceRequest => {
    const normalizedNotes = sessionNotes.trim();
    const payload: SessionAdvanceRequest = {
      elapsedAmount: sessionAmount,
      elapsedUnit: sessionUnit,
      simulate,
    };
    if (normalizedNotes) {
      payload.notes = normalizedNotes;
    }
    if (sessionTargets.length) {
      payload.targetNpcIds = sessionTargets;
    }
    return payload;
  };

  const handleSessionPreview = async () => {
    if (isOffline) {
      setSessionError("Offline: connect to preview session advances");
      return;
    }
    if (sessionAmount <= 0) {
      setSessionError("Elapsed amount must be at least 1");
      return;
    }
    setSessionPreviewing(true);
    setSessionError(null);
    try {
      const response = await fetch(`${baseApi}/sessions/advance`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(buildSessionPayload(true)),
      });
      if (!response.ok) {
        throw new Error("Unable to preview session advance");
      }
      const payload: SessionAdvanceResult = await response.json();
      setSessionPreview(payload);
    } catch (err) {
      setSessionPreview(null);
      setSessionError(err instanceof Error ? err.message : "Unknown error");
    } finally {
      setSessionPreviewing(false);
    }
  };

  const handleSessionAdvance = async () => {
    if (isOffline) {
      setSessionError("Offline: connect to apply session advances");
      return;
    }
    if (sessionAmount <= 0) {
      setSessionError("Elapsed amount must be at least 1");
      return;
    }
    setSessionApplying(true);
    setSessionError(null);
    try {
      const response = await fetch(`${baseApi}/sessions/advance`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(buildSessionPayload(false)),
      });
      if (!response.ok) {
        throw new Error("Unable to apply session advance");
      }
      const payload: SessionAdvanceResult = await response.json();
      if (payload.updatedNpcs) {
        applyNpcList(payload.updatedNpcs);
      } else {
        await reload();
      }
      setSessionPreview(payload);
    } catch (err) {
      setSessionError(err instanceof Error ? err.message : "Unknown error");
    } finally {
      setSessionApplying(false);
    }
  };

  const handleCopyText = async (text: string, label: string) => {
    if (!text) return;
    if (!navigator?.clipboard) {
      setCopyNotice("Clipboard unavailable");
      return;
    }
    try {
      await navigator.clipboard.writeText(text);
      setCopyNotice(`${label} copied`);
      if (copyNoticeTimeout.current) {
        window.clearTimeout(copyNoticeTimeout.current);
      }
      copyNoticeTimeout.current = window.setTimeout(() => setCopyNotice(null), 2000);
    } catch {
      setCopyNotice(`Failed to copy ${label}`);
    }
  };

  const showNoteStatus = (message: string | null, type: "success" | "error" | null = null) => {
    setNoteStatus(message);
    setNoteStatusType(type);
    if (noteStatusTimeout.current) {
      window.clearTimeout(noteStatusTimeout.current);
    }
    if (message) {
      noteStatusTimeout.current = window.setTimeout(() => {
        setNoteStatus(null);
        setNoteStatusType(null);
        noteStatusTimeout.current = null;
      }, 2500);
    }
  };

  const handleAddQuickNote = async () => {
    if (!selectedNpc) return;
    const trimmedNote = noteText.trim();
    if (!trimmedNote) return;
    if (isOffline) {
      showNoteStatus("Offline: connect to save notes", "error");
      return;
    }
    setNoteSubmitting(true);
    showNoteStatus(null);
    try {
      const response = await fetch(`${baseApi}/npcs/${selectedNpc.id}/notes`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          note: trimmedNote,
          sessionLabel: selectedNpc.lastSeenSession,
        }),
      });
      if (!response.ok) {
        throw new Error("Unable to save note");
      }
      const payload: { npc: NpcRecord } = await response.json();
      upsertNpc(payload.npc);
      setNoteText("");
      showNoteStatus("Note saved", "success");
    } catch (err) {
      showNoteStatus(err instanceof Error ? err.message : "Failed to save note", "error");
    } finally {
      setNoteSubmitting(false);
    }
  };

  const updateDraftField = (fieldKey: keyof NpcRecord, value: string | boolean) => {
    setDraftNpc((prev) => (prev ? { ...prev, [fieldKey]: value } : prev));
  };

  const commitNpcUpdate = async (patch: Partial<NpcRecord>) => {
    if (!selectedNpc) return;
    if (isOffline) {
      setError("Offline: connect to save changes");
      return;
    }
    try {
      setError(null);
      const response = await fetch(`${baseApi}/npcs/${selectedNpc.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });
      if (!response.ok) throw new Error("Unable to save NPC");
      const payload: { npc: NpcRecord } = await response.json();
      upsertNpc(payload.npc);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unknown error");
    }
  };

  const handleFieldBlur = (fieldKey: keyof NpcRecord) => {
    if (!selectedNpc || !draftNpc) return;
    const nextValue = draftNpc[fieldKey];
    if (nextValue === selectedNpc[fieldKey]) return;
    void commitNpcUpdate({ [fieldKey]: nextValue } as Partial<NpcRecord>);
  };

  const handleToggleSectionLock = (sectionKey: SectionKey) => {
    if (!draftNpc) return;
    const currentlyLocked = draftNpc.lockedSections?.[sectionKey] ?? false;
    const nextLock = !currentlyLocked;
    setDraftNpc((prev) =>
      prev
        ? {
            ...prev,
            lockedSections: { ...(prev.lockedSections ?? {}), [sectionKey]: nextLock },
          }
        : prev,
    );
    void commitNpcUpdate({
      lockedSections: { [sectionKey]: nextLock },
    } as Partial<NpcRecord>);
  };

  const handleApplyValidationFix = async (issue: ValidationIssue) => {
    if (!selectedNpc) return;
    setFixingIssueId(issue.id);
    try {
      await commitNpcUpdate(issue.quickFixPatch);
    } finally {
      setFixingIssueId((prev) => (prev === issue.id ? null : prev));
    }
  };

  const fieldInputStyle = {
    width: "100%",
    borderRadius: 6,
    border: "1px solid #2f3244",
    backgroundColor: "#0b0c10",
    color: "#f5f6fb",
    padding: "0.5rem",
    fontSize: "0.95rem",
  };

  const getReadonlyFieldValue = (field: SectionFieldDefinition, npc: NpcRecord) => {
    const value = npc[field.key];
    if (field.format) {
      return field.format(value as string | boolean | undefined);
    }
    if (typeof value === "boolean") {
      return formatBoolean(value);
    }
    return (value as string | undefined) ?? "Unknown";
  };

  const renderEditableField = (
    field: SectionFieldDefinition,
    value: string | boolean | undefined,
    sectionLocked: boolean,
  ) => {
    if (!detailNpc) return null;
    const label = (
      <span style={{ fontSize: "0.75rem", color: "#9ab1ff", marginBottom: "0.25rem", display: "block" }}>
        {field.label}
      </span>
    );

    if (field.type === "text") {
      const textValue = typeof value === "string" ? value : "";
      return (
        <>
          {label}
          <input
            value={textValue}
            onChange={(event) => updateDraftField(field.key, event.target.value)}
            onBlur={() => handleFieldBlur(field.key)}
            disabled={sectionLocked}
            style={{
              ...fieldInputStyle,
              cursor: sectionLocked ? "not-allowed" : "text",
            }}
          />
        </>
      );
    }

    if (field.type === "textarea") {
      const textValue = typeof value === "string" ? value : "";
      return (
        <>
          {label}
          <textarea
            value={textValue}
            onChange={(event) => updateDraftField(field.key, event.target.value)}
            onBlur={() => handleFieldBlur(field.key)}
            disabled={sectionLocked}
            style={{
              ...fieldInputStyle,
              minHeight: 90,
              resize: "vertical",
              cursor: sectionLocked ? "not-allowed" : "text",
            }}
          />
        </>
      );
    }

    if (field.type === "select") {
      const selectValue = typeof value === "string" ? value : statusOptions[0];
      return (
        <>
          {label}
          <select
            value={selectValue}
            onChange={(event) => {
              const nextValue = event.target.value;
              updateDraftField(field.key, nextValue);
              if (selectedNpc?.[field.key] !== nextValue) {
                void commitNpcUpdate({ [field.key]: nextValue } as Partial<NpcRecord>);
              }
            }}
            disabled={sectionLocked}
            style={{
              ...fieldInputStyle,
              cursor: sectionLocked ? "not-allowed" : "pointer",
            }}
          >
            {field.options?.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </>
      );
    }

    if (field.type === "checkbox") {
      const checked = Boolean(value);
      return (
        <label
          style={{
            display: "flex",
            alignItems: "center",
            gap: "0.5rem",
            fontSize: "0.85rem",
            color: sectionLocked ? "#7ee1a7" : "#f5f6fb",
          }}
        >
          <input
            type="checkbox"
            checked={checked}
            onChange={(event) => {
              const nextChecked = event.target.checked;
              updateDraftField(field.key, nextChecked);
              if (selectedNpc?.[field.key] !== nextChecked) {
                void commitNpcUpdate({ [field.key]: nextChecked } as Partial<NpcRecord>);
              }
            }}
            disabled={sectionLocked}
            style={{
              cursor: sectionLocked ? "not-allowed" : "pointer",
            }}
          />
          <span>{field.label}</span>
        </label>
      );
    }

    return renderField(field.label, value as string);
  };

  const canGenerateGuided = guidedPrompt.trim().length > 0;
  const detailNpc = draftNpc ?? selectedNpc;
  const validationIssues = useMemo(
    () => (selectedNpc ? computeValidationIssues(selectedNpc) : []),
    [selectedNpc],
  );
  const validationFixBusy = fixingIssueId !== null;
  const timelineEvents = selectedNpc?.timeline ?? [];
  const quickRoleplayText = detailNpc ? buildQuickRoleplayBlurb(detailNpc) : "";
  const quickRoleplayLines = quickRoleplayText ? quickRoleplayText.split("\n") : [];
  const fullNpcSummary = detailNpc ? buildFullNpcSummary(detailNpc) : "";
  const sessionsForSelectedNpc = useMemo(() => {
    if (!selectedNpc) return [];
    return sessions
      .map((session) => {
        const appearance = session.appearances.find((entry) => entry.npcId === selectedNpc.id);
        return appearance ? { session, appearance } : null;
      })
      .filter(Boolean) as { session: SessionRecord; appearance: SessionAppearanceRecord }[];
  }, [sessions, selectedNpc?.id]);

  const portraitImageSrc = selectedNpc?.portrait?.url ?? selectedNpc?.portrait?.placeholderUrl;
  const portraitBusy = selectedNpc?.id ? portraitLoadingId === selectedNpc.id : false;
  const portraitErrorVisible = Boolean(portraitError && selectedNpc?.id === portraitErrorId);
  const portraitPromptSnippet = selectedNpc?.portrait?.promptSnippet;
  const portraitRequestedAt = selectedNpc?.portrait?.requestedAt;
  const portraitUpdatedAt = selectedNpc?.portrait?.lastUpdatedAt;

  const locationOptions = useMemo(
    () =>
      Array.from(
        new Set(
          npcs
            .map((npc) => npc.location)
            .filter((location): location is string => Boolean(location))
            .sort(),
        ),
      ),
    [npcs],
  );

  const factionOptions = useMemo(
    () =>
      Array.from(
        new Set(
          npcs
            .map((npc) => npc.faction)
            .filter((faction): faction is string => Boolean(faction))
            .sort(),
        ),
      ),
    [npcs],
  );

  const filteredNpcs = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    return npcs.filter((npc) => {
      if (filters.introducedThisSession && !npc.introducedThisSession) return false;
      if (filters.needsFollowUp && !npc.needsFollowUp) return false;
      if (filters.location && npc.location !== filters.location) return false;
      if (filters.faction && npc.faction !== filters.faction) return false;
      const statusLabel = (npc.status ?? "Unknown") as NpcStatus;
      if (filters.status && statusLabel !== filters.status) return false;
      if (!term) return true;
      const haystack = [
        npc.name,
        npc.role,
        npc.location,
        npc.faction,
        npc.hook,
        npc.background,
        npc.notableTraits,
        npc.relationships,
      ].some((value) => value?.toLowerCase().includes(term));
      return haystack;
    });
  }, [npcs, filters, searchTerm]);

  useEffect(() => {
    if (selectedNpc && !filteredNpcs.some((npc) => npc.id === selectedNpc.id)) {
      setSelectedNpc(null);
    }
  }, [filteredNpcs, selectedNpc]);

  const resetFilters = () => {
    setSearchTerm("");
    setFilters(defaultFilters);
  };

  const handleSelectNpc = (npc: NpcRecord) => {
    setSelectedNpc((prev) => (prev?.id === npc.id ? null : npc));
  };

  const tableSummary = `Showing ${filteredNpcs.length} of ${npcs.length} NPC${npcs.length === 1 ? "" : "s"}`;

  const renderField = (label: string, value?: string) => (
    <div style={{ display: "flex", flexDirection: "column", minWidth: 0 }}>
      <span style={{ fontSize: "0.75rem", color: "#9ab1ff" }}>{label}</span>
      <span style={{ fontSize: "0.95rem", fontWeight: 600, color: "#f5f6fb", marginTop: 2 }}>
        {value ?? "Unknown"}
      </span>
    </div>
  );

  return (
    <main
      style={{
        fontFamily: "system-ui, sans-serif",
        backgroundColor: "#0b0c10",
        minHeight: "100vh",
        color: "#f5f6fb",
        padding: "2rem",
        display: "flex",
        flexDirection: "column",
        gap: "1.5rem",
      }}
    >
      {isOffline && (
        <div
          style={{
            padding: "0.75rem 1rem",
            borderRadius: 10,
            border: "1px solid #ffb347",
            backgroundColor: "#1b170f",
            color: "#ffdd8f",
            display: "flex",
            alignItems: "center",
            gap: "0.5rem",
          }}
        >
          <strong style={{ fontSize: "0.9rem" }}>Offline mode:</strong>
          <span style={{ fontSize: "0.85rem" }}>
            Showing cached NPCs. Connect to sync, generate, or update data.
          </span>
        </div>
      )}
      <section
        style={{
          border: "1px solid #232636",
          padding: "1.25rem",
          borderRadius: 12,
          backgroundColor: "#12141c",
          boxShadow: "0 15px 40px rgba(0, 0, 0, 0.5)",
        }}
      >
        <h1 style={{ margin: 0, fontSize: "2rem" }}>NPC Generator</h1>
        <p style={{ color: "#a6b1d0" }}>
          Generate a full NPC with identity, hooks, secrets, and a roleplay guide in one click.
        </p>
        <div style={{ display: "flex", gap: "1rem", flexWrap: "wrap" }}>
          <button
            onClick={handleGenerate}
            disabled={status === "loading" || isOffline}
            style={{
              padding: "0.75rem 1.5rem",
              borderRadius: 999,
              border: "none",
              background: "#7c5dfa",
              color: "white",
              fontSize: "1rem",
              cursor: status === "loading" || isOffline ? "not-allowed" : "pointer",
              boxShadow: "0 10px 20px rgba(124, 93, 250, 0.4)",
            }}
          >
            {status === "loading" ? "Generating..." : "Generate NPC"}
          </button>
          <button
            onClick={reload}
            disabled={status === "loading"}
            style={{
              padding: "0.75rem 1.5rem",
              borderRadius: 999,
              border: "1px solid #2f3244",
              background: "transparent",
              color: "#f5f6fb",
              fontSize: "1rem",
              cursor: "pointer",
            }}
          >
            Refresh List
          </button>
        </div>
        {lastGenerated && (
          <div
            style={{
              marginTop: "1rem",
              padding: "1rem",
              borderRadius: 12,
              backgroundColor: "#1d212f",
            }}
          >
            <h2 style={{ marginTop: 0 }}>Last generated NPC</h2>
            <p style={{ margin: "0.25rem 0", color: "#9ab1ff" }}>
              {lastGenerated.name} &middot; {lastGenerated.pronouns}
            </p>
            <p style={{ margin: 0 }}>{lastGenerated.howToRoleplay}</p>
          </div>
        )}
        {status === "error" && error && (
          <p style={{ color: "#ff7070", marginTop: "1rem" }}>Error: {error}</p>
        )}
      </section>

      <section
        style={{
          border: "1px solid #232636",
          padding: "1.25rem",
          borderRadius: 12,
          backgroundColor: "#0f101a",
          boxShadow: "0 10px 30px rgba(0, 0, 0, 0.35)",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
          <h2 style={{ margin: 0 }}>Backup & restore</h2>
          <p style={{ margin: 0, color: "#a6b1d0" }}>
            Export the current NPC/session dataset to JSON or import a backup to restore IDs, timelines,
            and appearance history.
          </p>
        </div>
        <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap", marginTop: "1rem" }}>
          <button
            onClick={handleExportData}
            disabled={exportingBackup || isOffline}
            style={{
              padding: "0.65rem 1.25rem",
              borderRadius: 999,
              border: "none",
              background: "#4eadff",
              color: "white",
              fontSize: "0.95rem",
              cursor: exportingBackup || isOffline ? "not-allowed" : "pointer",
              boxShadow: "0 10px 20px rgba(78, 173, 255, 0.35)",
              opacity: exportingBackup || isOffline ? 0.6 : 1,
            }}
          >
            {exportingBackup ? "Exporting…" : "Download current backup"}
          </button>
          <label
            style={{
              borderRadius: 999,
              border: "1px solid #2f3244",
              padding: "0.65rem 1.25rem",
              fontSize: "0.95rem",
              cursor: importingBackup || isOffline ? "not-allowed" : "pointer",
              color: "#f5f6fb",
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              gap: "0.5rem",
              backgroundColor: importingBackup || isOffline ? "#1f2235" : "transparent",
              opacity: importingBackup || isOffline ? 0.6 : 1,
            }}
          >
            <input
              ref={backupInputRef}
              type="file"
              accept=".json,application/json"
              disabled={importingBackup || isOffline}
              onChange={handleImportData}
              style={{ display: "none" }}
            />
            {importingBackup ? "Importing…" : "Upload backup to restore"}
          </label>
        </div>
        {backupMessage && (
          <p
            style={{
              marginTop: "0.75rem",
              fontSize: "0.85rem",
              color: backupMessageType === "error" ? "#ff7070" : "#7ee1a7",
            }}
          >
            {backupMessage}
          </p>
        )}
      </section>

      <section
        style={{
          border: "1px solid #232636",
          padding: "1.25rem",
          borderRadius: 12,
          backgroundColor: "#0d0f17",
          boxShadow: "0 10px 30px rgba(0, 0, 0, 0.35)",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: "0.5rem",
          }}
        >
          <div>
            <h2 style={{ margin: 0 }}>Session records</h2>
            <p style={{ margin: "0.25rem 0", color: "#a6b1d0" }}>
              Create session notes, capture NPC appearances, and keep every entry linked to the timeline.
            </p>
          </div>
          {sessionsLoading && (
            <p style={{ margin: 0, color: "#9ab1ff", fontSize: "0.85rem" }}>
              Loading sessions…
            </p>
          )}
        </div>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
            gap: "1rem",
            marginTop: "1rem",
          }}
        >
          <div
            style={{
              borderRadius: 12,
              border: "1px solid #1f2330",
              backgroundColor: "#0b0c12",
              padding: "1rem",
            }}
          >
            <strong style={{ display: "block", marginBottom: "0.5rem" }}>New session</strong>
            <label style={{ display: "flex", flexDirection: "column", gap: "0.25rem", fontSize: "0.85rem" }}>
              Title
              <input
                value={sessionCreationTitle}
                onChange={(event) => setSessionCreationTitle(event.target.value)}
                placeholder="Session title"
                style={{
                  borderRadius: 8,
                  border: "1px solid #2f3244",
                  backgroundColor: "#0d0f18",
                  color: "#f5f6fb",
                  padding: "0.5rem",
                }}
              />
            </label>
            <label style={{ display: "flex", flexDirection: "column", gap: "0.25rem", fontSize: "0.85rem" }}>
              Date
              <input
                type="date"
                value={sessionCreationDate}
                onChange={(event) => setSessionCreationDate(event.target.value)}
                style={{
                  borderRadius: 8,
                  border: "1px solid #2f3244",
                  backgroundColor: "#0d0f18",
                  color: "#f5f6fb",
                  padding: "0.5rem",
                }}
              />
            </label>
            <label style={{ display: "flex", flexDirection: "column", gap: "0.25rem", fontSize: "0.85rem" }}>
              Summary (optional)
              <textarea
                value={sessionCreationSummary}
                onChange={(event) => setSessionCreationSummary(event.target.value)}
                rows={3}
                placeholder="Quick summary of what happened this session"
                style={{
                  borderRadius: 8,
                  border: "1px solid #2f3244",
                  backgroundColor: "#0d0f18",
                  color: "#f5f6fb",
                  padding: "0.5rem",
                  resize: "vertical",
                }}
              />
            </label>
            <button
              onClick={handleCreateSessionRecord}
              disabled={sessionCreationBusy || !sessionCreationTitle.trim() || isOffline}
              style={{
                marginTop: "0.75rem",
                borderRadius: 999,
                border: "none",
                background: "#7c5dfa",
                color: "white",
                padding: "0.55rem 1.25rem",
                fontSize: "0.9rem",
                cursor:
                  sessionCreationBusy || !sessionCreationTitle.trim() || isOffline
                    ? "not-allowed"
                    : "pointer",
                opacity: sessionCreationBusy || !sessionCreationTitle.trim() || isOffline ? 0.6 : 1,
              }}
            >
              {sessionCreationBusy ? "Saving…" : "Create session"}
            </button>
            {sessionCreationError && (
              <p style={{ marginTop: "0.5rem", color: "#ff7070", fontSize: "0.85rem" }}>
                {sessionCreationError}
              </p>
            )}
          </div>
          <div
            style={{
              borderRadius: 12,
              border: "1px solid #1f2330",
              backgroundColor: "#0b0c12",
              padding: "1rem",
            }}
          >
            <strong style={{ display: "block", marginBottom: "0.5rem" }}>Mark NPC appearance</strong>
            <label style={{ display: "flex", flexDirection: "column", gap: "0.25rem", fontSize: "0.85rem" }}>
              Session
              <select
                value={appearanceSessionId}
                onChange={(event) => setAppearanceSessionId(event.target.value)}
                style={{
                  borderRadius: 8,
                  border: "1px solid #2f3244",
                  backgroundColor: "#0d0f18",
                  color: "#f5f6fb",
                  padding: "0.5rem",
                }}
              >
                <option value="">Select a session</option>
                {sessions.map((session) => (
                  <option key={session.id} value={session.id}>
                    {session.title} · {formatSessionDate(session.date)}
                  </option>
                ))}
              </select>
            </label>
            <label style={{ display: "flex", flexDirection: "column", gap: "0.25rem", fontSize: "0.85rem" }}>
              NPC
              <select
                value={appearanceNpcId}
                onChange={(event) => setAppearanceNpcId(event.target.value)}
                style={{
                  borderRadius: 8,
                  border: "1px solid #2f3244",
                  backgroundColor: "#0d0f18",
                  color: "#f5f6fb",
                  padding: "0.5rem",
                }}
              >
                <option value="">Select an NPC</option>
                {npcs.map((npc) => (
                  <option key={npc.id} value={npc.id}>
                    {npc.name} · {npc.role ?? "Role"}
                  </option>
                ))}
              </select>
            </label>
            <label style={{ display: "flex", flexDirection: "column", gap: "0.25rem", fontSize: "0.85rem" }}>
              Note (optional)
              <textarea
                value={appearanceNote}
                onChange={(event) => setAppearanceNote(event.target.value)}
                rows={2}
                placeholder="Optional per-session note"
                style={{
                  borderRadius: 8,
                  border: "1px solid #2f3244",
                  backgroundColor: "#0d0f18",
                  color: "#f5f6fb",
                  padding: "0.5rem",
                  resize: "vertical",
                }}
              />
            </label>
            <button
              onClick={handleMarkAppearance}
              disabled={
                appearanceBusy || !appearanceSessionId || !appearanceNpcId || isOffline
              }
              style={{
                marginTop: "0.75rem",
                borderRadius: 999,
                border: "none",
                background: "#4eadff",
                color: "white",
                padding: "0.55rem 1.25rem",
                fontSize: "0.9rem",
                cursor:
                  appearanceBusy || !appearanceSessionId || !appearanceNpcId || isOffline
                    ? "not-allowed"
                    : "pointer",
                opacity:
                  appearanceBusy || !appearanceSessionId || !appearanceNpcId || isOffline ? 0.6 : 1,
              }}
            >
              {appearanceBusy ? "Recording…" : "Record appearance"}
            </button>
            {appearanceMessage && (
              <p
                style={{
                  marginTop: "0.5rem",
                  fontSize: "0.85rem",
                  color: appearanceMessageType === "error" ? "#ff7070" : "#7ee1a7",
                }}
              >
                {appearanceMessage}
              </p>
            )}
          </div>
        </div>
        {sessionsError && (
          <p style={{ marginTop: "1rem", fontSize: "0.85rem", color: "#ff7070" }}>{sessionsError}</p>
        )}
        <div style={{ marginTop: "1rem", display: "grid", gap: "0.75rem" }}>
          {sessions.length === 0 ? (
            <p style={{ margin: 0, color: "#9ab1ff" }}>
              No session records yet. Create one above and start marking NPCs.
            </p>
          ) : (
            sessions.map((session) => (
              <div
                key={session.id}
                style={{
                  borderRadius: 12,
                  border: "1px solid #1f2330",
                  backgroundColor: "#0a0c14",
                  padding: "1rem",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    flexWrap: "wrap",
                    gap: "0.5rem",
                  }}
                >
                  <strong style={{ fontSize: "1rem" }}>{session.title}</strong>
                  <span style={{ fontSize: "0.8rem", color: "#a6b1d0" }}>
                    {formatSessionDate(session.date)}
                  </span>
                </div>
                {session.summary && (
                  <p style={{ margin: "0.25rem 0 0 0", fontSize: "0.85rem", color: "#f5f6fb" }}>
                    {session.summary}
                  </p>
                )}
                <div style={{ marginTop: "0.75rem" }}>
                  <span style={{ fontSize: "0.85rem", color: "#9ab1ff" }}>Appearances</span>
                  {session.appearances.length === 0 ? (
                    <p style={{ margin: "0.25rem 0 0 0", fontSize: "0.85rem", color: "#a6b1d0" }}>
                      No NPCs marked yet.
                    </p>
                  ) : (
                    <div
                      style={{
                        marginTop: "0.5rem",
                        display: "grid",
                        gap: "0.5rem",
                      }}
                    >
                      {session.appearances.map((appearance) => (
                        <div
                          key={`${session.id}-${appearance.npcId}-${appearance.recordedAt}`}
                          style={{
                            borderRadius: 10,
                            border: "1px solid #1f2330",
                            backgroundColor: "#0d0f18",
                            padding: "0.5rem",
                          }}
                        >
                          <button
                            onClick={() => handleSelectNpcFromAppearance(appearance.npcId)}
                            style={{
                              border: "none",
                              background: "transparent",
                              color: "#7ee1a7",
                              fontSize: "0.9rem",
                              fontWeight: 600,
                              cursor: "pointer",
                              padding: 0,
                            }}
                          >
                            {appearance.npcName}
                          </button>
                          {appearance.note && (
                            <p style={{ margin: "0.25rem 0 0 0", fontSize: "0.8rem", color: "#f5f6fb" }}>
                              Note: {appearance.note}
                            </p>
                          )}
                          <p style={{ margin: "0.25rem 0 0 0", fontSize: "0.75rem", color: "#a6b1d0" }}>
                            Recorded: {formatTimestamp(appearance.recordedAt)}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </section>

      <section
        style={{
          border: "1px solid #232636",
          padding: "1.25rem",
          borderRadius: 12,
          backgroundColor: "#10111b",
          boxShadow: "0 10px 40px rgba(0, 0, 0, 0.45)",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: "0.5rem" }}>
          <div>
            <h2 style={{ margin: 0 }}>Start session</h2>
            <p style={{ margin: "0.25rem 0", color: "#a6b1d0" }}>
              Enter the time elapsed since the last game, capture any world notes, and advance NPCs with a quick review.
            </p>
          </div>
          <div style={{ minWidth: "200px", width: "100%", maxWidth: "320px" }}>
            <label style={{ display: "flex", flexDirection: "column", gap: "0.25rem", fontSize: "0.85rem" }}>
              Time elapsed
              <input
                type="number"
                min={1}
                value={sessionAmount}
                onChange={(event) => setSessionAmount(Math.max(0, Number(event.target.value) || 0))}
                style={{
                  borderRadius: 8,
                  border: "1px solid #2f3244",
                  backgroundColor: "#0d0f1a",
                  color: "#f5f6fb",
                  padding: "0.5rem",
                }}
              />
            </label>
            <label style={{ display: "flex", flexDirection: "column", gap: "0.25rem", fontSize: "0.85rem" }}>
              Unit
              <select
                value={sessionUnit}
                onChange={(event) => setSessionUnit(event.target.value as SessionUnit)}
                style={{
                  borderRadius: 8,
                  border: "1px solid #2f3244",
                  backgroundColor: "#0d0f1a",
                  color: "#f5f6fb",
                  padding: "0.5rem",
                }}
              >
                {sessionUnitOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>
        <textarea
          value={sessionNotes}
          onChange={(event) => setSessionNotes(event.target.value)}
          rows={3}
          placeholder="Notes from the table, dramatic world events, or reminders for the update summary"
          style={{
            width: "100%",
            borderRadius: 8,
            border: "1px solid #2f3244",
            backgroundColor: "#14152a",
            color: "#f5f6fb",
            padding: "0.75rem",
            fontSize: "0.95rem",
            resize: "vertical",
            marginTop: "1rem",
          }}
        />
        <label
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "0.5rem",
            marginTop: "1rem",
            fontSize: "0.85rem",
          }}
        >
          Target NPCs (optional)
          <select
            multiple
            size={4}
            value={sessionTargets}
            onChange={(event) => {
              const selected = Array.from(event.target.selectedOptions).map((option) => option.value);
              setSessionTargets(selected);
            }}
            style={{
              borderRadius: 8,
              border: "1px solid #2f3244",
              backgroundColor: "#0d0f1a",
              color: "#f5f6fb",
              padding: "0.5rem",
              minHeight: 100,
            }}
          >
            {npcs.length === 0 && (
              <option value="" disabled>
                No NPCs yet
              </option>
            )}
            {npcs.map((npc) => (
              <option key={npc.id} value={npc.id}>
                {npc.name} · {npc.role ?? "Role"}
              </option>
            ))}
          </select>
          <span style={{ color: "#9ab1ff", fontSize: "0.75rem" }}>
            Leave the list empty to advance every NPC. Shift/Command click to multi-select.
          </span>
        </label>
        <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap", marginTop: "1rem" }}>
          <button
            onClick={handleSessionPreview}
            disabled={sessionPreviewing || sessionApplying || isOffline}
            style={{
              padding: "0.65rem 1.25rem",
              borderRadius: 999,
              border: "none",
              background: "#4eadff",
              color: "white",
              fontSize: "0.95rem",
              cursor: sessionPreviewing || sessionApplying || isOffline ? "not-allowed" : "pointer",
              boxShadow: "0 10px 20px rgba(78, 173, 255, 0.35)",
              opacity: sessionPreviewing || sessionApplying || isOffline ? 0.6 : 1,
            }}
          >
            {sessionPreviewing ? "Previewing…" : "Preview session advance"}
          </button>
          <button
            onClick={handleSessionAdvance}
            disabled={sessionApplying || sessionPreviewing || sessionAmount <= 0 || isOffline}
            style={{
              padding: "0.65rem 1.25rem",
              borderRadius: 999,
              border: "1px solid #2f3244",
              background: "transparent",
              color: "#f5f6fb",
              fontSize: "0.95rem",
              cursor:
                sessionApplying || sessionPreviewing || sessionAmount <= 0 || isOffline
                  ? "not-allowed"
                  : "pointer",
              opacity:
                sessionApplying || sessionPreviewing || sessionAmount <= 0 || isOffline ? 0.6 : 1,
            }}
          >
            {sessionApplying ? "Applying…" : "Apply session advance"}
          </button>
        </div>
        {sessionError && (
          <p style={{ color: "#ff7070", marginTop: "0.75rem", fontSize: "0.85rem" }}>{sessionError}</p>
        )}
        {sessionPreview && (
          <div
            style={{
              marginTop: "1rem",
              borderRadius: 12,
              border: "1px solid #2f3244",
              backgroundColor: "#0f101a",
              padding: "1rem",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                flexWrap: "wrap",
                gap: "0.5rem",
              }}
            >
              <div>
                <strong style={{ fontSize: "1rem" }}>
                  {sessionPreview.summary.simulated ? "Session preview" : "Session applied"}
                </strong>
                <p style={{ margin: "0.25rem 0", color: "#9ab1ff", fontSize: "0.85rem" }}>
                  Targeted {sessionPreview.summary.total} NPCs · {sessionPreview.summary.changed} changed ·{" "}
                  {sessionPreview.summary.unchanged} unchanged.
                </p>
              </div>
              <div style={{ textAlign: "right", minWidth: 180 }}>
                <p style={{ margin: 0, fontSize: "0.85rem", color: "#a6b1d0" }}>
                  Session: {sessionPreview.summary.sessionLabel}
                </p>
                <p style={{ margin: 0, fontSize: "0.8rem", color: "#a6b1d0" }}>
                  Elapsed: {sessionPreview.summary.elapsedLabel}
                </p>
                {sessionPreview.summary.notes && (
                  <p style={{ margin: "0.2rem 0 0 0", fontSize: "0.75rem", color: "#9ab1ff" }}>
                    Notes: {sessionPreview.summary.notes}
                  </p>
                )}
              </div>
            </div>
            <div style={{ display: "grid", gap: "0.75rem", marginTop: "1rem" }}>
              {sessionPreview.changes.map((change) => (
                <div
                  key={`${change.npcId}-${change.changedFields.join(",")}`}
                  style={{
                    borderRadius: 10,
                    border: "1px solid #1f2330",
                    backgroundColor: "#0b0f1a",
                    padding: "0.75rem",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      marginBottom: "0.5rem",
                    }}
                  >
                    <strong style={{ fontSize: "0.95rem" }}>{change.name}</strong>
                    <span
                      style={{
                        fontSize: "0.8rem",
                        color: change.changedFields.length ? "#7ee1a7" : "#c5c5c5",
                      }}
                    >
                      {change.changedFields.length ? `${change.changedFields.length} change(s)` : "No changes"}
                    </span>
                  </div>
                  {change.changedFields.length > 0 ? (
                    <ul style={{ margin: "0 0 0.5rem 1rem", padding: 0, color: "#f5f6fb" }}>
                      {change.changedFields.map((field) => (
                        <li key={`${change.npcId}-${field}`} style={{ marginBottom: "0.25rem" }}>
                          <strong style={{ color: "#9ab1ff" }}>{field}</strong>:{" "}
                          {formatSessionValue(change.before[field])} →{" "}
                          {formatSessionValue(change.after[field])}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p style={{ margin: "0 0 0.5rem 0", fontSize: "0.85rem", color: "#9ab1ff" }}>
                      This NPC was not targeted for changes.
                    </p>
                  )}
                  <p style={{ margin: 0, fontSize: "0.85rem", color: "#a6b1d0" }}>{change.rationale}</p>
                </div>
              ))}
              {sessionPreview.changes.length === 0 && (
                <p style={{ margin: 0, fontSize: "0.85rem", color: "#9ab1ff" }}>
                  No NPCs matched the selection. Adjust the target list or add NPCs before advancing.
                </p>
              )}
            </div>
          </div>
        )}
      </section>

      <section
        style={{
          border: "1px solid #232636",
          padding: "1.25rem",
          borderRadius: 12,
          backgroundColor: "#10111b",
          boxShadow: "0 10px 30px rgba(0, 0, 0, 0.35)",
        }}
      >
        <h2 style={{ margin: "0 0 0.5rem 0" }}>Guided generation</h2>
        <p style={{ color: "#a6b1d0", margin: "0 0 1rem 0" }}>
          Type 1–3 sentences or a quick phrase and set tone, setting, or danger so the NPC matches your
          moment.
        </p>
        <textarea
          value={guidedPrompt}
          onChange={(event) => setGuidedPrompt(event.target.value)}
          rows={3}
          placeholder="Try something like “tired dwarven baker who hates the mayor”"
          style={{
            width: "100%",
            borderRadius: 8,
            border: "1px solid #2f3244",
            backgroundColor: "#14152a",
            color: "#f5f6fb",
            padding: "0.75rem",
            fontSize: "0.95rem",
            resize: "vertical",
          }}
        />
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))",
            gap: "0.75rem",
            marginTop: "0.75rem",
          }}
        >
          <label style={{ display: "flex", flexDirection: "column", gap: "0.25rem", fontSize: "0.85rem" }}>
            Tone
            <select
              value={guidedTone}
              onChange={(event) => setGuidedTone(event.target.value as GuidedTone | "")}
              style={{
                borderRadius: 8,
                border: "1px solid #2f3244",
                backgroundColor: "#0d0f1a",
                color: "#f5f6fb",
                padding: "0.5rem",
              }}
            >
              <option value="">Any mood</option>
              {toneOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>
          <label style={{ display: "flex", flexDirection: "column", gap: "0.25rem", fontSize: "0.85rem" }}>
            Setting
            <select
              value={guidedSetting}
              onChange={(event) => setGuidedSetting(event.target.value as GuidedSetting | "")}
              style={{
                borderRadius: 8,
                border: "1px solid #2f3244",
                backgroundColor: "#0d0f1a",
                color: "#f5f6fb",
                padding: "0.5rem",
              }}
            >
              <option value="">Any location</option>
              {settingOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>
          <label style={{ display: "flex", flexDirection: "column", gap: "0.25rem", fontSize: "0.85rem" }}>
            Danger
            <select
              value={guidedDanger}
              onChange={(event) => setGuidedDanger(event.target.value as GuidedDangerLevel | "")}
              style={{
                borderRadius: 8,
                border: "1px solid #2f3244",
                backgroundColor: "#0d0f1a",
                color: "#f5f6fb",
                padding: "0.5rem",
              }}
            >
              <option value="">Any danger level</option>
              {dangerOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap", marginTop: "1rem" }}>
          <button
            onClick={handleGuidedGenerate}
            disabled={status === "loading" || !canGenerateGuided || isOffline}
            style={{
              padding: "0.65rem 1.25rem",
              borderRadius: 999,
              border: "none",
              background: "#4eadff",
              color: "white",
              fontSize: "0.95rem",
              cursor: status === "loading" || !canGenerateGuided || isOffline ? "not-allowed" : "pointer",
              boxShadow: "0 10px 20px rgba(78, 173, 255, 0.35)",
              opacity: status === "loading" || !canGenerateGuided || isOffline ? 0.6 : 1,
            }}
          >
            {status === "loading" ? "Generating..." : "Guided generate"}
          </button>
          <button
            onClick={handleGuidedRegenerate}
            disabled={status === "loading" || !lastGuidedOptions || isOffline}
            style={{
              padding: "0.65rem 1.25rem",
              borderRadius: 999,
              border: "1px solid #2f3244",
              background: "transparent",
              color: "#f5f6fb",
              fontSize: "0.95rem",
              cursor:
                status === "loading" || !lastGuidedOptions || isOffline ? "not-allowed" : "pointer",
              opacity: status === "loading" || !lastGuidedOptions || isOffline ? 0.6 : 1,
            }}
          >
            Regenerate last guided prompt
          </button>
        </div>
        {lastGuidedOptions && (
          <p style={{ marginTop: "0.75rem", color: "#9ab1ff", fontSize: "0.85rem" }}>
            Last guided prompt: <span style={{ color: "#f5f6fb" }}>{lastGuidedOptions.prompt}</span>
          </p>
        )}
      </section>

      <section
        style={{
          border: "1px solid #232636",
          padding: "1.25rem",
          borderRadius: 12,
          backgroundColor: "#0f101a",
          boxShadow: "0 10px 40px rgba(0, 0, 0, 0.45)",
        }}
      >
        <header
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "0.75rem",
            marginBottom: "1rem",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", gap: "1rem", flexWrap: "wrap" }}>
            <div>
              <h2 style={{ margin: 0 }}>NPC Roster</h2>
              <p style={{ margin: 0, color: "#a6b1d0" }}>{tableSummary}</p>
            </div>
            <div style={{ minWidth: "220px", flex: 1 }}>
              <input
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
                placeholder="Search name, location, faction, hook..."
                style={{
                  width: "100%",
                  borderRadius: 8,
                  border: "1px solid #2f3244",
                  backgroundColor: "#14152a",
                  color: "#f5f6fb",
                  padding: "0.5rem 0.75rem",
                  fontSize: "0.95rem",
                }}
              />
            </div>
          </div>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
              gap: "0.75rem",
            }}
          >
            <label style={{ display: "flex", alignItems: "center", gap: "0.5rem", fontSize: "0.85rem" }}>
              <input
                type="checkbox"
                checked={filters.introducedThisSession}
                onChange={() =>
                  setFilters((prev) => ({ ...prev, introducedThisSession: !prev.introducedThisSession }))
                }
              />
              Introduced this session
            </label>
            <label style={{ display: "flex", alignItems: "center", gap: "0.5rem", fontSize: "0.85rem" }}>
              <input
                type="checkbox"
                checked={filters.needsFollowUp}
                onChange={() => setFilters((prev) => ({ ...prev, needsFollowUp: !prev.needsFollowUp }))}
              />
              Needs follow-up
            </label>
            <label style={{ display: "flex", flexDirection: "column", gap: "0.25rem", fontSize: "0.85rem" }}>
              In current location
              <select
                value={filters.location}
                onChange={(event) => setFilters((prev) => ({ ...prev, location: event.target.value }))}
                style={{
                  borderRadius: 8,
                  border: "1px solid #2f3244",
                  backgroundColor: "#0d0f1a",
                  color: "#f5f6fb",
                  padding: "0.5rem",
                }}
              >
                <option value="">Any location</option>
                {locationOptions.map((location) => (
                  <option key={location} value={location}>
                    {location}
                  </option>
                ))}
              </select>
            </label>
            <label style={{ display: "flex", flexDirection: "column", gap: "0.25rem", fontSize: "0.85rem" }}>
              By faction
              <select
                value={filters.faction}
                onChange={(event) => setFilters((prev) => ({ ...prev, faction: event.target.value }))}
                style={{
                  borderRadius: 8,
                  border: "1px solid #2f3244",
                  backgroundColor: "#0d0f1a",
                  color: "#f5f6fb",
                  padding: "0.5rem",
                }}
              >
                <option value="">Any faction</option>
                {factionOptions.map((faction) => (
                  <option key={faction} value={faction}>
                    {faction}
                  </option>
                ))}
              </select>
            </label>
            <label style={{ display: "flex", flexDirection: "column", gap: "0.25rem", fontSize: "0.85rem" }}>
              Status
              <select
                value={filters.status}
                onChange={(event) =>
                  setFilters((prev) => ({ ...prev, status: event.target.value as NpcStatus | "" }))
                }
                style={{
                  borderRadius: 8,
                  border: "1px solid #2f3244",
                  backgroundColor: "#0d0f1a",
                  color: "#f5f6fb",
                  padding: "0.5rem",
                }}
              >
                <option value="">Any status</option>
                {statusOptions.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </label>
            <button
              onClick={resetFilters}
              style={{
                borderRadius: 8,
                border: "1px solid #2f3244",
                background: "transparent",
                color: "#f5f6fb",
                padding: "0.5rem 0.75rem",
                fontSize: "0.85rem",
                cursor: "pointer",
              }}
            >
              Reset filters
            </button>
          </div>
        </header>

        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead>
              <tr>
                <th style={{ textAlign: "left", padding: "0.75rem", borderBottom: "1px solid #1f2330" }}>Name</th>
                <th style={{ textAlign: "left", padding: "0.75rem", borderBottom: "1px solid #1f2330" }}>Role</th>
                <th style={{ textAlign: "left", padding: "0.75rem", borderBottom: "1px solid #1f2330" }}>Location</th>
                <th style={{ textAlign: "left", padding: "0.75rem", borderBottom: "1px solid #1f2330" }}>Faction</th>
                <th style={{ textAlign: "left", padding: "0.75rem", borderBottom: "1px solid #1f2330" }}>Status</th>
                <th style={{ textAlign: "left", padding: "0.75rem", borderBottom: "1px solid #1f2330" }}>Last seen</th>
                <th style={{ textAlign: "left", padding: "0.75rem", borderBottom: "1px solid #1f2330" }}>Hook</th>
              </tr>
            </thead>
            <tbody>
              {filteredNpcs.map((npc) => {
                const statusLabel = (npc.status ?? "Unknown") as NpcStatus;
                return (
                  <tr
                    key={npc.id}
                    onClick={() => handleSelectNpc(npc)}
                    style={{
                      cursor: "pointer",
                      backgroundColor: selectedNpc?.id === npc.id ? "#1f2235" : "transparent",
                    }}
                  >
                    <td style={{ padding: "0.75rem", borderBottom: "1px solid #1f2330" }}>
                      <div style={{ fontWeight: 600 }}>{npc.name}</div>
                      <div style={{ fontSize: "0.85rem", color: "#9ab1ff" }}>{npc.pronouns ?? ""}</div>
                    </td>
                    <td style={{ padding: "0.75rem", borderBottom: "1px solid #1f2330" }}>
                      {npc.role ?? "Unknown"}
                    </td>
                    <td style={{ padding: "0.75rem", borderBottom: "1px solid #1f2330" }}>
                      {npc.location ?? "Unknown"}
                    </td>
                    <td style={{ padding: "0.75rem", borderBottom: "1px solid #1f2330" }}>
                      {npc.faction ?? "Unknown"}
                    </td>
                    <td style={{ padding: "0.75rem", borderBottom: "1px solid #1f2330" }}>
                      <span style={{ color: statusAccent[statusLabel], fontWeight: 600 }}>{statusLabel}</span>
                    </td>
                    <td style={{ padding: "0.75rem", borderBottom: "1px solid #1f2330" }}>
                      {npc.lastSeenSession ?? "Unknown"}
                    </td>
                    <td style={{ padding: "0.75rem", borderBottom: "1px solid #1f2330" }}>
                      {truncate(npc.hook, 80)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {filteredNpcs.length === 0 && (
          <p style={{ marginTop: "1rem", color: "#a6b1d0" }}>
            No NPCs match those filters. Try adjusting search or clearing filters.
          </p>
        )}

        {selectedNpc && (
          <section
            style={{
              marginTop: "1.25rem",
              border: "1px solid #2f3244",
              borderRadius: 12,
              padding: "1.25rem",
              backgroundColor: "#141625",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", gap: "1rem", flexWrap: "wrap" }}>
              <div style={{ minWidth: 0 }}>
                <h3 style={{ margin: 0 }}>
                  {selectedNpc.name} ·{" "}
                  <span style={{ fontWeight: 400, color: "#9ab1ff" }}>{selectedNpc.role ?? "Role"}</span>
                </h3>
                <p style={{ margin: "0.25rem 0", fontSize: "0.9rem" }}>
                  {selectedNpc.location ?? "Unknown location"} · {selectedNpc.faction ?? "Unknown faction"}
                </p>
                <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
                  {selectedNpc.introducedThisSession && (
                    <span style={{ color: "#7ee1a7", fontSize: "0.8rem" }}>Introduced this session</span>
                  )}
                  {selectedNpc.needsFollowUp && (
                    <span style={{ color: "#f6c875", fontSize: "0.8rem" }}>Needs follow-up</span>
                  )}
                </div>
              </div>
              <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
                <button
                  onClick={() => handleCopyText(selectedNpc.name, "Name")}
                  style={{
                    borderRadius: 999,
                    border: "1px solid #2f3244",
                    background: "transparent",
                    color: "#f5f6fb",
                    padding: "0.35rem 0.9rem",
                    cursor: "pointer",
                  }}
                >
                  Copy name
                </button>
                <button
                  onClick={() => handleCopyText(quickRoleplayText, "Quick roleplay blurb")}
                  style={{
                    borderRadius: 999,
                    border: "1px solid #2f3244",
                    background: "transparent",
                    color: "#f5f6fb",
                    padding: "0.35rem 0.9rem",
                    cursor: "pointer",
                  }}
                >
                  Copy quick roleplay
                </button>
                <button
                  onClick={() => handleCopyText(fullNpcSummary, "Full NPC summary")}
                  style={{
                    borderRadius: 999,
                    border: "1px solid #2f3244",
                    background: "transparent",
                    color: "#f5f6fb",
                    padding: "0.35rem 0.9rem",
                    cursor: "pointer",
                  }}
                >
                  Copy full summary
                </button>
                <button
                  onClick={() => setSelectedNpc(null)}
                  style={{
                    borderRadius: 999,
                    border: "1px solid #2f3244",
                    background: "transparent",
                    color: "#f5f6fb",
                    padding: "0.35rem 0.9rem",
                    cursor: "pointer",
                  }}
                >
                  Close
                </button>
              </div>
            </div>
            <div
              style={{
                marginTop: "0.75rem",
                borderRadius: 12,
                border: "1px solid #1f2330",
                backgroundColor: "#0b0f14",
                padding: "1rem",
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  gap: "0.75rem",
                  flexWrap: "wrap",
                  alignItems: "center",
                }}
              >
                <strong style={{ fontSize: "1rem" }}>Last known situation</strong>
                <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
                  {selectedNpc.introducedThisSession && (
                    <span style={{ color: "#7ee1a7", fontSize: "0.75rem" }}>Introduced this session</span>
                  )}
                  {selectedNpc.needsFollowUp && (
                    <span style={{ color: "#f6c875", fontSize: "0.75rem" }}>Needs follow-up</span>
                  )}
                </div>
              </div>
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))",
                  gap: "0.75rem",
                  marginTop: "0.75rem",
                }}
              >
                <div>
                  <span style={{ fontSize: "0.75rem", color: "#9ab1ff" }}>Status</span>
                  <p
                    style={{
                      margin: "0.1rem 0 0 0",
                      fontWeight: 600,
                      color: statusAccent[(selectedNpc.status ?? "Unknown") as NpcStatus],
                    }}
                  >
                    {selectedNpc.status ?? "Unknown"}
                  </p>
                </div>
                <div>
                  <span style={{ fontSize: "0.75rem", color: "#9ab1ff" }}>Location</span>
                  <p style={{ margin: "0.1rem 0 0 0" }}>{selectedNpc.location ?? "Unknown"}</p>
                </div>
                <div>
                  <span style={{ fontSize: "0.75rem", color: "#9ab1ff" }}>Faction</span>
                  <p style={{ margin: "0.1rem 0 0 0" }}>{selectedNpc.faction ?? "Unknown"}</p>
                </div>
                <div>
                  <span style={{ fontSize: "0.75rem", color: "#9ab1ff" }}>Last seen</span>
                  <p style={{ margin: "0.1rem 0 0 0" }}>{selectedNpc.lastSeenSession ?? "Unknown"}</p>
                </div>
              </div>
              <p style={{ margin: "0.5rem 0 0 0", fontSize: "0.85rem", color: "#f5f6fb" }}>
                Relationships: {truncate(selectedNpc.relationships, 120) ?? "Unknown"}
              </p>
            </div>
            {copyNotice && (
              <p style={{ marginTop: "0.75rem", color: "#7ee1a7", fontSize: "0.85rem" }}>{copyNotice}</p>
            )}
            {selectedNpc?.portrait && (
              <div
                style={{
                  marginTop: "1rem",
                  borderRadius: 12,
                  border: "1px solid #232636",
                  backgroundColor: "#0d0f1a",
                  padding: "1rem",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    gap: "1rem",
                    flexWrap: "wrap",
                    alignItems: "center",
                  }}
                >
                  {portraitImageSrc && (
                    <img
                      src={portraitImageSrc}
                      alt="NPC portrait"
                      style={{
                        width: 180,
                        height: 240,
                        borderRadius: 12,
                        objectFit: "cover",
                        border: "1px solid #1f2330",
                        backgroundColor: "#0b0c10",
                      }}
                    />
                  )}
                  <div style={{ flex: "1 1 260px" }}>
                    <div
                      style={{
                        display: "flex",
                        flexDirection: "column",
                        gap: "0.35rem",
                      }}
                    >
                      <span style={{ fontSize: "0.85rem", color: "#9ab1ff" }}>
                        Status:{" "}
                        <strong style={{ color: "#f5f6fb" }}>{selectedNpc.portrait.status}</strong>
                      </span>
                      <span style={{ fontSize: "0.85rem", color: "#9ab1ff" }}>
                        Source:{" "}
                        <strong style={{ color: "#f5f6fb" }}>{selectedNpc.portrait.source}</strong>
                      </span>
                      {portraitPromptSnippet && (
                        <span style={{ fontSize: "0.85rem", color: "#9ab1ff" }}>
                          Prompt: <strong style={{ color: "#f5f6fb" }}>{portraitPromptSnippet}</strong>
                        </span>
                      )}
                      {portraitRequestedAt && (
                        <span style={{ fontSize: "0.8rem", color: "#a6b1d0" }}>
                          Requested: {new Date(portraitRequestedAt).toLocaleString()}
                        </span>
                      )}
                      {portraitUpdatedAt && (
                        <span style={{ fontSize: "0.8rem", color: "#a6b1d0" }}>
                          Updated: {new Date(portraitUpdatedAt).toLocaleString()}
                        </span>
                      )}
                    </div>
                    <button
                      onClick={() => requestPortraitUpdate(selectedNpc.id)}
                      disabled={portraitBusy}
                      style={{
                        marginTop: "0.75rem",
                        borderRadius: 999,
                        border: "none",
                        background: "#7c5dfa",
                        color: "white",
                        padding: "0.55rem 1.35rem",
                        fontSize: "0.9rem",
                        cursor: portraitBusy ? "not-allowed" : "pointer",
                        opacity: portraitBusy ? 0.6 : 1,
                      }}
                    >
                      {portraitBusy ? "Generating portrait..." : "Regenerate portrait"}
                    </button>
                    {portraitErrorVisible && (
                      <p style={{ marginTop: "0.5rem", color: "#ff7070", fontSize: "0.85rem" }}>
                        {portraitError}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            )}
            <div
              style={{
                marginTop: "1rem",
                borderRadius: 12,
                border: "1px solid #232636",
                backgroundColor: "#0d0f1a",
                padding: "1rem",
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  flexWrap: "wrap",
                  gap: "0.5rem",
                }}
              >
                <strong style={{ fontSize: "1rem" }}>Quick Roleplay</strong>
                <span style={{ fontSize: "0.75rem", color: "#a6b1d0" }}>Voice, phrases, goals</span>
              </div>
              <div style={{ marginTop: "0.75rem", display: "grid", gap: "0.5rem" }}>
                {quickRoleplayLines.map((line, index) => (
                  <p key={`${line}-${index}`} style={{ margin: 0, fontSize: "0.9rem", lineHeight: 1.4 }}>
                    {line}
                  </p>
                ))}
              </div>
            </div>
            <div
              style={{
                marginTop: "1rem",
                borderRadius: 12,
                border: "1px solid #232636",
                backgroundColor: "#0d0f1a",
                padding: "1rem",
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  flexWrap: "wrap",
                  gap: "0.5rem",
                }}
              >
                <strong style={{ fontSize: "1rem" }}>Sessions appeared in</strong>
                <span style={{ fontSize: "0.75rem", color: "#a6b1d0" }}>Quick links to the session records</span>
              </div>
              <div
                style={{
                  marginTop: "0.75rem",
                  display: "grid",
                  gap: "0.75rem",
                }}
              >
                {sessionsForSelectedNpc.length === 0 ? (
                  <p style={{ margin: 0, fontSize: "0.85rem", color: "#9ab1ff" }}>
                    No recorded appearances yet. Mark them below or during the next session.
                  </p>
                ) : (
                  sessionsForSelectedNpc.map(({ session, appearance }) => (
                    <div
                      key={`${session.id}-${appearance.npcId}-${appearance.recordedAt}`}
                      style={{
                        borderRadius: 10,
                        border: "1px solid #1f2330",
                        backgroundColor: "#0b0c14",
                        padding: "0.75rem",
                      }}
                    >
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          flexWrap: "wrap",
                          gap: "0.25rem",
                        }}
                      >
                        <button
                          onClick={() => setAppearanceSessionId(session.id)}
                          style={{
                            border: "none",
                            background: "transparent",
                            color: "#7ee1a7",
                            fontWeight: 600,
                            cursor: "pointer",
                            padding: 0,
                            fontSize: "0.95rem",
                          }}
                        >
                          {session.title}
                        </button>
                        <span style={{ fontSize: "0.8rem", color: "#a6b1d0" }}>
                          {formatSessionDate(session.date)}
                        </span>
                      </div>
                      {appearance.note && (
                        <p style={{ margin: "0.25rem 0 0 0", fontSize: "0.85rem", color: "#f5f6fb" }}>
                          Note: {appearance.note}
                        </p>
                      )}
                      <p style={{ margin: "0.25rem 0 0 0", fontSize: "0.75rem", color: "#9ab1ff" }}>
                        Recorded: {formatTimestamp(appearance.recordedAt)}
                      </p>
                    </div>
                  ))
                )}
              </div>
            </div>
            <div style={{ marginTop: "1.25rem", display: "grid", gap: "1rem" }}>
            {detailNpc &&
              detailSectionSchema.map((section) => {
                  const sectionLocked = detailNpc.lockedSections?.[section.key] ?? false;
                  return (
                    <div
                      key={section.key}
                      style={{
                        borderRadius: 12,
                        border: "1px solid #232636",
                        padding: "1rem",
                        backgroundColor: "#131625",
                      }}
                    >
                      <div
                        style={{
                          marginBottom: "0.75rem",
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          gap: "0.75rem",
                          flexWrap: "wrap",
                        }}
                      >
                        <h4 style={{ margin: 0, fontSize: "1rem", color: "#f5f6fb" }}>{section.title}</h4>
                        <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                          <span style={{ fontSize: "0.8rem", color: sectionLocked ? "#7ee1a7" : "#a6b1d0" }}>
                            {sectionLocked ? "Locked" : "Unlocked"}
                          </span>
                          <button
                            onClick={() => handleToggleSectionLock(section.key)}
                            style={{
                              borderRadius: 999,
                              border: "1px solid #2f3244",
                              background: sectionLocked ? "#7ee1a7" : "transparent",
                              color: "#f5f6fb",
                              padding: "0.35rem 0.9rem",
                              fontSize: "0.85rem",
                              cursor: "pointer",
                            }}
                          >
                            {sectionLocked ? "Unlock section" : "Lock section"}
                          </button>
                        </div>
                      </div>
                      <div
                        style={{
                          display: "grid",
                          gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
                          gap: "0.75rem",
                        }}
                      >
                        {section.fields.map((field, index) => {
                          const fieldValue = detailNpc[field.key];
                          return (
                            <div
                              key={`${section.key}-${field.key}-${index}`}
                              style={{
                                borderRadius: 8,
                                border: "1px solid #1f2330",
                                backgroundColor: "#0d0f1b",
                                padding: "0.75rem",
                              }}
                            >
                              {field.type === "readonly"
                                ? renderField(field.label, getReadonlyFieldValue(field, detailNpc))
                                : renderEditableField(field, fieldValue, sectionLocked)}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                );
              })}
          </div>
          {validationIssues.length > 0 && (
            <div
              style={{
                marginTop: "1.25rem",
                borderRadius: 12,
                border: "1px solid #5f410f",
                backgroundColor: "#120b07",
                padding: "1rem",
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  flexWrap: "wrap",
                  gap: "0.5rem",
                }}
              >
                <div>
                  <strong style={{ fontSize: "1rem", color: "#ffb86c" }}>Safety checks</strong>
                  <p style={{ margin: "0.25rem 0 0 0", fontSize: "0.85rem", color: "#a6b1d0" }}>
                    Warnings never block the sheet. Apply a suggested fix to keep the record consistent.
                  </p>
                </div>
                <span style={{ fontSize: "0.75rem", color: "#f6c875" }}>Non-blocking alerts</span>
              </div>
              <div style={{ marginTop: "0.75rem", display: "grid", gap: "0.75rem" }}>
                {validationIssues.map((issue) => (
                  <div
                    key={issue.id}
                    style={{
                      borderRadius: 10,
                      border: "1px solid #3e2d0f",
                      backgroundColor: "#1b1207",
                      padding: "0.75rem",
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        gap: "0.75rem",
                        flexWrap: "wrap",
                        alignItems: "center",
                      }}
                    >
                      <strong style={{ fontSize: "0.95rem", color: "#f5f6fb" }}>{issue.title}</strong>
                      <button
                        onClick={() => handleApplyValidationFix(issue)}
                        disabled={validationFixBusy}
                        style={{
                          borderRadius: 999,
                          border: "1px solid #2f3244",
                          background: validationFixBusy ? "transparent" : "#7ee1a7",
                          color: validationFixBusy ? "#a6b1d0" : "#0b0c10",
                          padding: "0.35rem 0.9rem",
                          fontSize: "0.85rem",
                          cursor: validationFixBusy ? "not-allowed" : "pointer",
                        }}
                      >
                        {fixingIssueId === issue.id ? "Applying fix…" : issue.quickFixLabel}
                      </button>
                    </div>
                    <p style={{ margin: "0.35rem 0 0 0", fontSize: "0.85rem", color: "#a6b1d0" }}>
                      {issue.detail}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
            <div
              style={{
                marginTop: "1.25rem",
                borderRadius: 12,
                border: "1px solid #232636",
                backgroundColor: "#0c0f16",
                padding: "1rem",
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  flexWrap: "wrap",
                  gap: "0.5rem",
                }}
              >
                <strong style={{ fontSize: "1rem" }}>Timeline</strong>
                <span style={{ fontSize: "0.75rem", color: "#a6b1d0" }}>Most recent entries first</span>
              </div>
              <div
                style={{
                  marginTop: "0.75rem",
                  display: "flex",
                  gap: "0.5rem",
                  flexWrap: "wrap",
                  alignItems: "center",
                }}
              >
                <input
                  value={noteText}
                  onChange={(event) => setNoteText(event.target.value)}
                  placeholder="Add a quick note (e.g., promised to help the party)"
                  style={{
                    flex: "1 1 240px",
                    borderRadius: 8,
                    border: "1px solid #2f3244",
                    backgroundColor: "#0d0f1a",
                    color: "#f5f6fb",
                    padding: "0.65rem 0.75rem",
                    fontSize: "0.9rem",
                  }}
                  disabled={noteSubmitting}
                />
                <button
                  onClick={handleAddQuickNote}
                  disabled={noteSubmitting || !noteText.trim() || isOffline}
                  style={{
                    borderRadius: 999,
                    border: "none",
                    background: "#7c5dfa",
                    color: "white",
                    padding: "0.55rem 1.35rem",
                    fontSize: "0.9rem",
                    cursor:
                      noteSubmitting || !noteText.trim() || isOffline ? "not-allowed" : "pointer",
                    opacity: noteSubmitting || !noteText.trim() || isOffline ? 0.6 : 1,
                  }}
                >
                  {noteSubmitting ? "Saving note…" : "Add note"}
                </button>
              </div>
              {noteStatus && (
                <p
                  style={{
                    marginTop: "0.5rem",
                    fontSize: "0.85rem",
                    color: noteStatusType === "error" ? "#ff7070" : "#7ee1a7",
                  }}
                >
                  {noteStatus}
                </p>
              )}
              <div style={{ marginTop: "1rem", display: "grid", gap: "0.75rem" }}>
                {timelineEvents.length === 0 ? (
                  <p style={{ margin: 0, fontSize: "0.85rem", color: "#9ab1ff" }}>
                    No timeline entries yet. Add a note or wait for the next session update.
                  </p>
                ) : (
                  timelineEvents.map((event) => (
                    <div
                      key={event.id}
                      style={{
                        borderRadius: 10,
                        border: "1px solid #1f2330",
                        backgroundColor: "#0a0d14",
                        padding: "0.75rem",
                      }}
                    >
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          flexWrap: "wrap",
                          gap: "0.5rem",
                        }}
                      >
                        <span style={{ fontSize: "0.75rem", color: "#a6b1d0" }}>
                          {formatTimestamp(event.timestamp)}
                        </span>
                        <span
                          style={{
                            fontSize: "0.75rem",
                            padding: "0.1rem 0.6rem",
                            borderRadius: 999,
                            border: "1px solid",
                            borderColor: timelineTypeColors[event.type],
                            color: timelineTypeColors[event.type],
                          }}
                        >
                          {timelineTypeLabels[event.type]}
                        </span>
                      </div>
                      <strong style={{ fontSize: "0.95rem", display: "block", marginTop: "0.35rem" }}>
                        {event.title}
                      </strong>
                      {event.detail && (
                        <p style={{ margin: "0.25rem 0", fontSize: "0.85rem", color: "#f5f6fb" }}>
                          {event.detail}
                        </p>
                      )}
                      {(event.sessionLabel || event.elapsed) && (
                        <p style={{ margin: "0.1rem 0", fontSize: "0.75rem", color: "#9ab1ff" }}>
                          {event.sessionLabel && <>Session: {event.sessionLabel}</>}
                          {event.sessionLabel && event.elapsed && <> · </>}
                          {event.elapsed && <>Elapsed: {event.elapsed}</>}
                        </p>
                      )}
                      {event.fields && event.fields.length > 0 && (
                        <p style={{ margin: "0.1rem 0 0 0", fontSize: "0.75rem", color: "#a6b1d0" }}>
                          Fields: {event.fields.join(", ")}
                        </p>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          </section>
        )}
      </section>
    </main>
  );
}
