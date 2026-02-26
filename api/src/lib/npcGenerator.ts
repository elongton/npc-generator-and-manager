import { randomUUID } from "crypto";
import { buildInitialPortrait, PortraitRecord } from "./portraitGenerator";

const names = [
  "Miren Tavis",
  "Samell Vare",
  "Iseph High",
  "Jonah Brim",
  "Liora Wisp",
  "Talen Ore",
  "Corin Haze",
  "Keela Fenn",
  "Pallas Ryme",
  "Nareth Tuly",
];

const pronounSets = [
  "she/her",
  "he/him",
  "they/them",
  "she/they",
  "he/they",
  "ze/zir",
  "Unknown",
];

const ancestries = [
  "Human of the Emerald Marches",
  "Half-elf from the Moonlit Spires",
  "Dwarven engineer born in Redvein Hold",
  "Goblin-born tinkerer from Glitter Gulch",
  "Tiefling scholar raised at Ashwood Academy",
  "Dragonborn wanderer tracing bronze wyrms",
  "Halfling apprentice from Lowbarrels",
  "Gnomish pilot raised over the Sky-Barrens",
  "Aasimar seeker touched by the void",
  "Orcish exile with a forgotten clan",
];

const ageRanges = [
  "Early 20s (youthful and impatient)",
  "Mid 30s weathered by travel",
  "Late 40s carrying quiet fatigue",
  "Over 60 with joints that ache",
  "Late teens brimming with dreams",
  "Unknown age; looks ageless",
];

const appearanceSummaries = [
  "High cheekbones framed by a jagged silver tattoo; skin carries scorch marks from lightning storms.",
  "Stocky frame wrapped in soot-dulled leather and brass, always smelling faintly of rain.",
  "Tangles of charcoal hair, a crooked smile, and a half-missing ear stitched with copper thread.",
  "Pale skin dusted with constellations; temples gilded in copper filigree and move with dancer's precision.",
  "Scarred forearms beneath flowing dyed sleeves; wears a necklace of glass vials that softly click.",
  "Tall silhouette cloaked in crow feathers that whisper with every step.",
  "Short and statuesque with freckles like ink splatters; sharp eyes miss nothing.",
  "Lean with callused hands, usually polishing a mechanical spider that crawls obediently on the floor.",
  "Bright green hair braided into knotwork, carrying a faint shimmer of eldritch light.",
  "Warm smile framed by a salt-and-pepper beard; old trade tattoos peek from layered linen.",
];

const notableTraits = [
  "Calculating and patient yet secretly generous.",
  "Hot-tempered, loyal, stubborn to a fault.",
  "Soft-spoken and perceptive; notices overlooked causes.",
  "Charismatic liar with a quip ready for every lie.",
  "Careful planner who loves maps but fears trust.",
  "Loud laugh and improbable optimism masking a left-shoulder scar.",
  "Stoic guardian; last to retreat, secretly writes poetry.",
  "Restless dreamer unafraid of danger; forgets meals during investigations.",
  "Clever mechanic always sketching blueprints, rarely sleeps.",
  "Counselor of soldiers, carries a pouch of calming herbs.",
];

const voices = [
  "Gravelly tone trending toward quiet growls.",
  "Soft baritone that swells like a tide.",
  "Quick, clipped staccato; constantly counts syllables.",
  "Airy and musical with a teasing lilt.",
  "Speaks slowly, as though each word must be earned.",
  "Murmurs high under stress, then settles to calm bass.",
  "Raspy chuckle punctuates even dire warnings.",
  "Icy quiet until emotions spill into a flood of laughter.",
  "Hoarse chuckle like wind through dry reeds.",
  "Teacher's cadence with a steel thread.",
];

const backgrounds = [
  "Raised in a caravan of storm-chasers; learned to navigate by lightning.",
  "Former guild messenger who memorized districts to outrun bandits.",
  "Apprenticed to a retired pirate who now runs a noodle stall.",
  "Keeps a family farm in shadow of a volcano, left to chase rumors.",
  "Trained as a city watch alchemist but fled after uncovering corruption.",
  "Monastic scribe from the Sable Library who misprinted a prophecy.",
  "Child of diplomats; shuffled between courts and taught politics early.",
  "Burglar-turned-none-slight bounty hunter with a soft spot for orphans.",
  "Former circus acrobat whose troupe was lost to the border wars.",
  "Healer of an underground clinic devoted to refugees and outcasts.",
];

const motivations = [
  "Hunt down the cult that outcasted their mentor.",
  "Find a safe haven for the displaced people they secretly shelter.",
  "Uncover the truth behind a vanished artifact.",
  "Protect a small settlement from encroaching miners.",
  "Earn a reputation as the most honest broker in the city.",
  "Keep a promise to a dying friend by finishing their research.",
  "Build a crew of unlikely specialists to challenge a rival faction.",
  "Forge a treaty between two bickering villages.",
  "Stay alive long enough to write a final letter home.",
  "Find a successor for the hidden watch post they alone guard.",
];

const factions = [
  "Riverwatch Guard",
  "Obsidian Assembly",
  "Serene Lantern Order",
  "Ironbind Cartographers",
  "Mercantile League of Brightport",
  "Lotusbound Scholars",
  "Gilded Hawks",
  "Hollow Coalition",
  "Storm-Song Collective",
  "Freebooter Kin",
];

const relationshipHooks = [
  "Lifesaver to an indebted herbalist who might still warn the Guard.",
  "Secretly mentors a jittery apprentice whose magic she keeps hidden.",
  "Sibling of a famous bard who cannot reveal the truth.",
  "Mismatched pair with a gruff mercenary who once saved them from bandits.",
  "Occasional sparring partner with a noble who is secretly a friend.",
  "Maintains a clandestine line to a captain of smugglers.",
  "Keeps in touch with a rival they once betrayed to save a town.",
  "Handles the affairs of a mute student who guards a prophecy.",
  "Has a betrothed somewhere across the sea they've never met.",
  "Protects a foster clan of street kids in exchange for news.",
];

const secretsPool = [
  "Woken by shard of a shattered spear, they hear whispers of storm giants.",
  "Has a mark on their palm that glows only when lying.",
  "Still owes a life debt to a dragon bound under the city.",
  "Ritually bound to a lost spirit that shares dreams nightly.",
  "Once betrayed their own faction to save a child; no one knows.",
  "Carries a concealed map to a buried ruin beneath their hometown.",
  "Speaks to a quiet stone idol that gives cryptic warnings.",
  "Their true face is hidden by subtle glamour; others only see faint flaws.",
  "Keeps the final stanza of a prophecy in a locket.",
  "Can feel the heartbeat of the sea when holding a tide-glass.",
];

const roleplayTips = [
  "Play them as a grounded narrator who leans in to listen before answering.",
  "Let them fidget with their necklace while plotting next moves.",
  "Give them a habit of mirroring whoever they talk to when unsure.",
  "Use pauses where they swallow old guilt but finish with hopeful edges.",
  "Give them a tiny ritual (tapping a scar or straightening a tie) before each lie.",
  "Let their laugh start soft but swell when rallying allies.",
  "Make them speak in metaphors borrowed from weather phenomena.",
  "Have them be blunt but soft; bluntness protects while softness invites trust.",
  "Let them quote some obscure proverb when the matter turns serious.",
  "Keep them mostly quiet, but let a single baritone word shift a room.",
];

const favoritePhrases = [
  "Trust the rhythm of the city, even when it doesn't match yours.",
  "We keep moving so the past can't catch us with its debts.",
  "The first lie was a kindness; the next is survival.",
  "I trade secrets for silence and keep the balance.",
  "Stick to the edge where the shadows still belong to you.",
  "You do your part, I'll do mine, and no one asks questions.",
  "A promise is nothing without the fire to back it up.",
  "Everyone has a weakness; I just keep mine invisible.",
  "Keep your friends close, but the ledger closer.",
  "If it can't be fixed with a trick, we find another way.",
];

const immediateGoals = [
  "Secure a quiet rendezvous far from the watchful eyes of the Guard.",
  "Smuggle a crate of forbidden herbs past the trade gate before dawn.",
  "Patch together the prototype before the rival faction strikes.",
  "Calm the refugees long enough to organize a credible defense.",
  "Deliver the letter without tipping off the rival mage.",
  "Find a loyal crew who still remembers how to read constellations.",
  "Convince the captain to look the other way on tonight's cargo.",
  "Steal back a memory kept in a tide-worn locket.",
  "Learn the truth before the festival ends and the city forgets.",
  "Make one honest trade that earns trust for a change.",
];

const pressurePoints = [
  "Their sibling is still in chains, and the city knows it.",
  "A debt to a bygone mentor will burn the neighborhood if unpaid.",
  "The last time they failed, it cost a village its water supply.",
  "Those they protect are the only reason they still breathe.",
  "They owe their silence to someone with a very wronged name.",
  "A single misstep would hand their secrets to the wrong ears.",
  "The rival faction already holds a price on their head.",
  "Their childhood town still believes they betrayed them.",
  "The artifact they guard can tear open the sky if mishandled.",
  "They fear losing the small kindnesses that keep them human.",
];

export const cityLocations = [
  "The copper-lit alleys of Harlan's Reach.",
  "The smog-dense forges beside Thorn River.",
  "The floating bazaar in Noctil City.",
  "The soot-slick tunnels beneath Grayport.",
  "Lanterned boardwalks and market stalls in the Slant District of Brightmark.",
];

export const wildernessLocations = [
  "The mossy spires of Valegate sanctuary.",
  "An abandoned lighthouse on the Spine of the Sea.",
  "A caravan gate outside the Whispering Dunes.",
  "A hidden tavern in the Moonfen marshes.",
  "An icebound research outpost near Frostfall.",
  "A ruin-strewn plateau above Sunscar Rift.",
];

export const defaultLocations = [...cityLocations, ...wildernessLocations];

const roleOptions = [
  "Guild archivist",
  "Streetwise fixer",
  "Reluctant bodyguard",
  "Arcane cartographer",
  "Borderland merchant",
  "Ritual cook",
  "Unlicensed herbalist",
  "Engineer for the caravan",
  "Disgraced noble liaison",
  "Drunken poet",
];

const statusOptions = ["Alive", "Missing", "Dead", "Unknown"] as const;

const sessionHooks = [
  "The Ember Rally",
  "The Floodgate Truce",
  "The Sootged Eventide",
  "Whisperdock Inheritance",
  "The Lanterns' Deal",
  "The Ruinwatch Call",
  "The Frostcap Summit",
  "The Copper Lattice",
  "Seabloom Assembly",
];

const oneLineHooks = [
  "Nose in too many court plots to stay safe.",
  "Keeps secrets the Guard would pay to learn.",
  "Travels with an unregistered relic that hums softly.",
  "Always turns up where smuggling routes collide.",
  "Promised to protect someone no one remembers.",
  "Favors daring plans and debtors with nothing left to lose.",
  "Flips a coin before every lie; still, they get found out.",
  "Bonds with stray animals that carry messages.",
  "Speaks in soft threats that feel like songs.",
];

export const randomSessionLabel = () =>
  `Session ${Math.floor(Math.random() * 20) + 1} · ${pick(sessionHooks)}`;

const randomBoolean = (chance = 0.5) => Math.random() < chance;

type ProfessionHint = {
  keywords: string[];
  label: string;
};

type TemperamentHint = {
  keywords: string[];
  description: string;
};

export type GuidedTone = "comic" | "serious";
export type GuidedSetting = "city" | "wilderness";
export type GuidedDangerLevel = "low" | "medium" | "high";
export type GenerationMode = "fully_generated" | "guided";
export type NpcStatus = (typeof statusOptions)[number];

export type NewNpcData = {
  name: string;
  role?: string;
  pronouns?: string;
  ancestry?: string;
  ageRange?: string;
  appearance?: string;
  notableTraits?: string;
  voice?: string;
  background?: string;
  motivations?: string;
  location?: string;
  faction?: string;
  relationships?: string;
  secrets?: string;
  howToRoleplay?: string;
  favoritePhrase?: string;
  immediateGoal?: string;
  pressurePoint?: string;
  prompt?: string;
  tone?: GuidedTone;
  setting?: GuidedSetting;
  dangerLevel?: GuidedDangerLevel;
  status?: NpcStatus;
  lastSeenSession?: string;
  hook?: string;
  introducedThisSession?: boolean;
  needsFollowUp?: boolean;
  generationMode?: GenerationMode;
  portrait?: PortraitRecord;
  lockedSections?: Record<string, boolean>;
};

export type GuidedNpcOptions = {
  prompt?: string;
  tone?: GuidedTone;
  setting?: GuidedSetting;
  dangerLevel?: GuidedDangerLevel;
};

const professionHints: ProfessionHint[] = [
  { keywords: ["baker", "cook"], label: "baker" },
  { keywords: ["smith", "blacksmith"], label: "blacksmith" },
  { keywords: ["guard", "watch"], label: "city watch" },
  { keywords: ["mage", "wizard", "sorcerer", "warlock"], label: "spellcaster" },
  { keywords: ["healer", "medic", "doctor", "alchemist"], label: "healer" },
  { keywords: ["ranger", "hunter"], label: "ranger" },
  { keywords: ["merchant", "trader", "vendor", "shopkeep"], label: "merchant" },
  { keywords: ["rogue", "thief", "sneak"], label: "scout-rogue" },
];

const temperamentHints: TemperamentHint[] = [
  { keywords: ["tired", "weary"], description: "a heavy-lidded weariness that still keeps them steady." },
  { keywords: ["grumpy", "irritable"], description: "a grumbling edge that muffles warmth with a warning." },
  { keywords: ["angry", "hate", "hates"], description: "anger simmering like red coals waiting for a spark." },
  { keywords: ["cheerful", "happy", "bubbly"], description: "bubble-loud optimism that cracks jokes even under pressure." },
  { keywords: ["restless", "restive", "nervous"], description: "restless energy that twitches toward every exit." },
  { keywords: ["stoic", "calm", "steady"], description: "a stoic calm that feels immovable even when chaos swirls." },
  { keywords: ["curious", "inquisitive", "nosy"], description: "a curiosity that pries at secrets with a gentle grin." },
];

const dangerHooks: Record<GuidedDangerLevel, string> = {
  low: "They keep the danger dial low and step aside when trouble comes near.",
  medium: "They shoulder moderate risk with a practiced shrug.",
  high: "They seem to invite chaos and relish close calls.",
};

const toneGuidance: Record<GuidedTone, readonly string[]> = {
  comic: [
    "Treat every sentence like a pitch for a tavern gag.",
    "Lean into their mischief and wink while they talk.",
    "Let their seriousness crack under a silly running joke.",
  ],
  serious: [
    "Hold your breath and match their solemn cadence.",
    "Let them measure every word and keep a quiet intensity.",
    "Play them like a calm strategist who sizes up threats.",
  ],
};

const hookMatchers = [
  /\bwho\b\s+([^.,]+)/i,
  /\bthat\b\s+([^.,]+)/i,
  /\bwith\b\s+([^.,]+)/i,
  /\band\b\s+([^.,]+)/i,
];

const pick = <T>(items: readonly T[]): T => {
  const index = Math.floor(Math.random() * items.length);
  return items[index];
};

const joinFragments = (...parts: Array<string | undefined>): string =>
  parts.filter(Boolean).join(" ");

const createPromptSnippet = (prompt: string): string => {
  const normalized = prompt.replace(/\s+/g, " ").trim();
  const sentence = normalized.split(/[.?!]/)[0]?.trim() ?? normalized;
  if (sentence.length > 120) {
    return `${sentence.slice(0, 117).trim()}...`;
  }
  return sentence || normalized;
};

const findProfessionFromPrompt = (prompt: string): string | undefined => {
  const normalized = prompt.toLowerCase();
  const hint = professionHints.find((entry) =>
    entry.keywords.some((keyword) => normalized.includes(keyword)),
  );
  return hint?.label;
};

const findTemperamentFromPrompt = (prompt: string): string | undefined => {
  const normalized = prompt.toLowerCase();
  const hint = temperamentHints.find((entry) =>
    entry.keywords.some((keyword) => normalized.includes(keyword)),
  );
  return hint?.description;
};

const findHookSegment = (prompt: string): string | undefined => {
  for (const matcher of hookMatchers) {
    const match = prompt.match(matcher);
    if (match?.[1]) {
      return match[1].trim();
    }
  }
  return undefined;
};

const capitalize = (value: string | undefined): string | undefined =>
  value ? value.charAt(0).toUpperCase() + value.slice(1) : undefined;

const applyGuidedContext = (npc: NewNpcData, options?: GuidedNpcOptions): NewNpcData => {
  const promptText = options?.prompt?.trim();
  if (!promptText) {
    return npc;
  }

  const snippet = createPromptSnippet(promptText);
  const profession = findProfessionFromPrompt(promptText);
  const temperament = findTemperamentFromPrompt(promptText);
  const hookSegment = findHookSegment(promptText) ?? snippet;

  const background = joinFragments(
    profession
      ? `Prompt cast them as a ${profession}; that trade still shades their story.`
      : `Prompt says: ${snippet}.`,
    npc.background,
  );

  const traitNote = temperament
    ? `Tone flagged by the prompt: ${temperament}`
    : `Prompt tone: ${snippet}.`;
  const notableTrait = joinFragments(traitNote, npc.notableTraits);

  const relationships = joinFragments(
    `Relationships orbit around ${capitalize(hookSegment)}.`,
    npc.relationships,
  );

  const motivations = joinFragments(
    `Driven by ${capitalize(hookSegment)} and the tension you laid out.`,
    npc.motivations,
  );

  const dangerNote = options?.dangerLevel ? dangerHooks[options.dangerLevel] : undefined;
  const secrets = joinFragments(dangerNote, npc.secrets);

  const toneNote = options?.tone ? pick(toneGuidance[options.tone]) : undefined;
  const howToRoleplay = joinFragments(npc.howToRoleplay, toneNote);

  const voiceAdd = options?.tone
    ? options.tone === "comic"
      ? "Crack a smile and treat danger like a punchline."
      : "Keep a steady, serious tone under pressure."
    : undefined;
  const voice = joinFragments(npc.voice, voiceAdd);

  return {
    ...npc,
    background,
    notableTraits: notableTrait,
    relationships,
    motivations,
    secrets,
    voice,
    howToRoleplay,
  };
};

export function generateNpc(options?: GuidedNpcOptions): NewNpcData {
  const name = pick(names);
  const pronouns = pick(pronounSets);
  const ancestry = pick(ancestries);
  const ageRange = pick(ageRanges);
  const appearance = pick(appearanceSummaries);
  const notableTrait = pick(notableTraits);
  const voice = pick(voices);
  const background = pick(backgrounds);
  const motivation = pick(motivations);
  const faction = pick(factions);
  const relationships = pick(relationshipHooks);
  const secrets = pick(secretsPool);
  const howToRoleplay = pick(roleplayTips);
  const role = pick(roleOptions);
  const status = pick(statusOptions);
  const lastSeenSession = randomSessionLabel();
  const hook = pick(oneLineHooks);
  const introducedThisSession = randomBoolean(0.4);
  const needsFollowUp = randomBoolean(0.45);
  const favoritePhrase = pick(favoritePhrases);
  const immediateGoal = pick(immediateGoals);
  const pressurePoint = pick(pressurePoints);

  const locationPool = options?.setting
    ? options.setting === "city"
      ? cityLocations
      : wildernessLocations
    : defaultLocations;
  const location = pick(locationPool);

  const ensure = (value: string | undefined): string => value ?? "Unknown";

  const baseNpc: NewNpcData = {
    name,
    pronouns: ensure(pronouns),
    ancestry: ensure(ancestry),
    ageRange: ensure(ageRange),
    appearance: ensure(appearance),
    notableTraits: ensure(notableTrait),
    voice: ensure(voice),
    background: ensure(background),
    motivations: ensure(motivation),
    location: ensure(location),
    faction: ensure(faction),
    relationships: ensure(relationships),
    secrets: ensure(secrets),
    howToRoleplay: ensure(howToRoleplay),
    favoritePhrase: ensure(favoritePhrase),
    immediateGoal: ensure(immediateGoal),
    pressurePoint: ensure(pressurePoint),
    prompt: options?.prompt?.trim(),
    tone: options?.tone,
    setting: options?.setting,
    dangerLevel: options?.dangerLevel,
    generationMode: options?.prompt ? "guided" : "fully_generated",
    role,
    status,
    lastSeenSession,
    hook,
    introducedThisSession,
    needsFollowUp,
    lockedSections: {},
  };

  const guidedNpc = applyGuidedContext(baseNpc, options);
  const portrait = buildInitialPortrait({
    appearance: guidedNpc.appearance,
    prompt: guidedNpc.prompt,
  });

  return {
    ...guidedNpc,
    portrait,
  };
}
