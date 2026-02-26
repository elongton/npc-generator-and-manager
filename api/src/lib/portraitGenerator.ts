import { randomUUID } from "crypto";

export type PortraitContext = {
  appearance?: string;
  prompt?: string;
};

export type PortraitStatus = "pending" | "ready" | "error";
export type PortraitSource = "placeholder" | "generated";

export type PortraitRecord = {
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

const escapeXml = (value: string): string =>
  value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

const clampLine = (value: string, limit = 32): string => {
  const trimmed = value.trim();
  if (trimmed.length <= limit) return trimmed;
  return `${trimmed.slice(0, limit - 3).trim()}...`;
};

const normalizeSeed = (value: string): string => value.replace(/[^a-zA-Z0-9]/g, "").toLowerCase();

const createPromptSnippet = (prompt?: string): string | undefined => {
  const normalized = prompt?.replace(/\s+/g, " ").trim();
  if (!normalized) return undefined;
  const sentence = normalized.split(/[.?!]/)[0]?.trim() ?? normalized;
  if (!sentence) return undefined;
  if (sentence.length > 120) {
    return `${sentence.slice(0, 117).trim()}...`;
  }
  return sentence;
};

const hashValue = (value: string): number => {
  let hash = 0;
  for (const char of value) {
    hash = (hash * 31 + char.codePointAt(0)!) % 360;
  }
  return hash;
};

const buildSvg = (
  lines: string[],
  gradientId: string,
  hue: number,
  accentHue: number,
  label: string,
): string => {
  const safeLines = lines.length ? lines : ["NPC"];
  const textColor = "rgba(255,255,255,0.9)";
  const helperColor = "rgba(255,255,255,0.65)";
  const lineElements = safeLines
    .map(
      (line, index) => `<text x=\"50%\" y=\"${210 + index * 48}\" text-anchor=\"middle\" font-family=\"Inter, system-ui, sans-serif\" font-size=\"35\" fill=\"${textColor}\" font-weight=\"600\">${escapeXml(line)}</text>`,
    )
    .join("");
  const svg = `<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 360 480\">  <defs>    <linearGradient id=\"${gradientId}\" x1=\"0%\" y1=\"0%\" x2=\"100%\" y2=\"100%\">      <stop offset=\"0%\" stop-color=\"hsl(${hue}, 60%, 28%)\"/>      <stop offset=\"100%\" stop-color=\"hsl(${accentHue}, 70%, 40%)\"/>    </linearGradient>  </defs>  <rect width=\"100%\" height=\"100%\" rx=\"32\" fill=\"url(#${gradientId})\" stroke=\"rgba(255, 255, 255, 0.2)\" stroke-width=\"2\"/>  ${lineElements}  <text x=\"50%\" y=\"420\" text-anchor=\"middle\" font-size=\"14\" font-family=\"Inter, system-ui, sans-serif\" fill=\"${helperColor}\">    ${escapeXml(label)}  </text></svg>`;
  return `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`;
};

const buildLines = (primary?: string, secondary?: string): string[] => {
  const lines: string[] = [];
  if (primary) lines.push(clampLine(primary));
  if (secondary && secondary !== primary) lines.push(clampLine(secondary));
  return lines;
};

const buildPlaceholderUrl = (context: PortraitContext, paletteId: string): string => {
  const snippet = createPromptSnippet(context.prompt);
  const lines = buildLines(context.appearance ?? snippet, snippet);
  const seedForHue = lines.join(" ") || "placeholder";
  const hue = hashValue(seedForHue);
  const accentHue = (hue + 45) % 360;
  return buildSvg(lines, paletteId, hue, accentHue, "Placeholder portrait");
};

export function buildInitialPortrait(context: PortraitContext): PortraitRecord {
  const now = new Date().toISOString();
  const paletteId = normalizeSeed(randomUUID());
  const placeholderUrl = buildPlaceholderUrl(context, paletteId);
  return {
    status: "pending",
    source: "placeholder",
    placeholderUrl,
    seed: paletteId,
    requestedAt: now,
    lastUpdatedAt: now,
    appearanceHint: context.appearance,
    promptSnippet: createPromptSnippet(context.prompt),
  };
}

export function buildGeneratedPortrait(
  context: PortraitContext,
  previous?: PortraitRecord,
): PortraitRecord {
  const now = new Date().toISOString();
  const paletteId = normalizeSeed(randomUUID());
  const snippet = createPromptSnippet(context.prompt);
  const lines = buildLines(context.appearance ?? snippet, snippet);
  const seedForHue = lines.join(" ") || "generated";
  const hue = hashValue(seedForHue);
  const accentHue = (hue + 70) % 360;
  const url = buildSvg(lines, paletteId, hue, accentHue, snippet ? "Guided portrait" : "Generated portrait");
  const placeholderUrl = previous?.placeholderUrl ?? buildPlaceholderUrl(context, paletteId);
  return {
    status: "ready",
    source: "generated",
    placeholderUrl,
    url,
    seed: paletteId,
    requestedAt: now,
    lastUpdatedAt: now,
    appearanceHint: context.appearance,
    promptSnippet: snippet,
  };
}
