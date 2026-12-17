import { getModules } from "@valenced/modules/finders";
import { withProps } from "@valenced/modules/finders/filters";
import { before } from "@valenced/patcher";
import { Design } from "@valenced/discord/design";
import Page from "@valenced/components/Page";
import type { PluginApi } from "@valenced/plugins/types";

type Settings = {
  autoUwu: boolean; intensity: number; protectMarvelRivals: boolean;
  protectCommonWords: boolean; protectedWords: string; customSwaps: string;
  addSuffix: boolean; suffixChance: number; doubleSuffixChance: number;
  addPrefix: boolean; prefixChance: number; stutterChance: number; customSuffixes: string;
};

const DEFAULTS: Settings = {
  autoUwu: true, intensity: 1, protectMarvelRivals: true, protectCommonWords: true,
  protectedWords: "", customSwaps: "", addSuffix: true, suffixChance: 100,
  doubleSuffixChance: 10, addPrefix: false, prefixChance: 15, stutterChance: 10,
  customSuffixes: "",
};

let settingsCache: Partial<Settings> | undefined;

function UwuifierSettings({ api }: { api: PluginApi<{ jsonStorage: Settings }> }) {
  const { Stack, TableRowGroup, TableSwitchRow, Text, TextInput, Slider } = Design;
  const stored = api.jsonStorage.use();
  const settings = { ...DEFAULTS, ...(stored ?? {}) };
  const update = (patch: Partial<Settings>) => { void api.jsonStorage.set(patch); };

  const percentSlider = (label: string, value: number, onChange: (value: number) => void) => (
    <Stack spacing={6} style={{ paddingHorizontal: 16, paddingVertical: 12 }}>
      <Stack direction="horizontal" justify="space-between">
        <Text variant="text-md/medium">{label}</Text>
        <Text variant="text-md/medium" color="text-subtle">{Math.round(value)}%</Text>
      </Stack>
      <Slider minimumValue={0} maximumValue={100} step={1} value={value} onValueChange={onChange} />
    </Stack>
  );

  return (
    <Page spacing={0}>
      <Stack spacing={16} style={{ paddingBottom: 32 }}>
        <TableRowGroup title="General">
          <TableSwitchRow label="Automatically uwuify outgoing messages" value={settings.autoUwu} onValueChange={autoUwu => update({ autoUwu })} />
          <TableSwitchRow label="Protect Marvel Rivals terms" subLabel="Heroes, ranks, and game terms stay unchanged." value={settings.protectMarvelRivals} onValueChange={protectMarvelRivals => update({ protectMarvelRivals })} />
          <TableSwitchRow label="Protect common words and slang" subLabel="Avoids awkward replacements such as 'well' and 'lol'." value={settings.protectCommonWords} onValueChange={protectCommonWords => update({ protectCommonWords })} />
        </TableRowGroup>
        <TableRowGroup title="Style">
          <Stack spacing={6} style={{ paddingHorizontal: 16, paddingVertical: 12 }}>
            <Stack direction="horizontal" justify="space-between">
              <Text variant="text-md/medium">UwU intensity</Text>
              <Text variant="text-md/medium" color="text-subtle">{settings.intensity}</Text>
            </Stack>
            <Slider minimumValue={1} maximumValue={3} step={1} value={settings.intensity} onValueChange={intensity => update({ intensity })} />
          </Stack>
          <TableSwitchRow label="Add a suffix" value={settings.addSuffix} onValueChange={addSuffix => update({ addSuffix })} />
          {percentSlider("Suffix chance", settings.suffixChance, suffixChance => update({ suffixChance }))}
          {percentSlider("Double suffix chance", settings.doubleSuffixChance, doubleSuffixChance => update({ doubleSuffixChance }))}
          <TableSwitchRow label="Add an action prefix" value={settings.addPrefix} onValueChange={addPrefix => update({ addPrefix })} />
          {percentSlider("Prefix chance", settings.prefixChance, prefixChance => update({ prefixChance }))}
          {percentSlider("Stutter chance", settings.stutterChance, stutterChance => update({ stutterChance }))}
        </TableRowGroup>
        <TableRowGroup title="Custom words">
          <Stack spacing={8} style={{ paddingHorizontal: 16, paddingVertical: 12 }}>
            <TextInput label="Protected words" value={settings.protectedWords} onChange={protectedWords => update({ protectedWords })} placeholder="word, phrase, another word" />
            <Text color="text-subtle" variant="text-sm/normal">Comma-separated words or phrases that should remain unchanged.</Text>
            <TextInput label="Custom swaps" value={settings.customSwaps} onChange={customSwaps => update({ customSwaps })} placeholder="marvel=marbel, rivals=ribals" />
            <Text color="text-subtle" variant="text-sm/normal">Comma-separated fixed replacements in from=to format.</Text>
            <TextInput label="Custom suffixes" value={settings.customSuffixes} onChange={customSuffixes => update({ customSuffixes })} placeholder="uwu, :3, nya~" />
            <Text color="text-subtle" variant="text-sm/normal">Extra suffixes added to the built-in choices.</Text>
          </Stack>
        </TableRowGroup>
      </Stack>
    </Page>
  );
}
function getSetting<K extends keyof Settings>(key: K): Settings[K] {
  const value = settingsCache?.[key];
  return value === undefined || value === null ? DEFAULTS[key] : value as Settings[K];
}
const str = (k: keyof Settings) => String(getSetting(k) ?? "");
const num = (k: keyof Settings) => Number(getSetting(k)) || 0;
const bool = (k: keyof Settings) => !!getSetting(k);

const DEFAULT_SUFFIXES = [
  ":3", ":3c", "uwu", "UwU", "owo", "OwO", "x3", "rawr x3", "nya~", "nyaa~",
  ">w<", "^w^", "~", "~uwu", "(◕ᴗ◕✿)", "(´• ω •`)", "ʕ•ᴥ•ʔ", "(•ᴗ•)", "(≧◡≦)",
  ">.<", "uwu~", "owo?", "hehe~", ":33", ":3 <3", "*nuzzles*", "*wiggles tail*",
  "*blushes*", "*pounces on u*", "*nuzzles u*", "*tail wag*", "*purrs*", "*boops ur nose*",
];
const DEFAULT_PREFIXES = [
  "*notices ur message*", "*blushes*", "*nuzzles*", "*wiggles*", "*giggles*", "*boops ur nose*",
];
const COMMON_WORDS = ["well", "will", "all", "call", "tell", "still", "feel", "kill", "real", "ill", "fall", "full", "pull"];
const SLANG = new RegExp(
  "\\b(?:lo+l+|lm+f?a+o+|rofl|omg|omfg|wtf|idk|ngl|tbh|imo|irl|smh|fr|rn|lmk|brb|afk|lfg|gg+|ggs|wp|gl|hf|ez|lowk|lowkey)\\b", "gi",
);
const MARVEL_RIVALS = [
  "marvel rivals", "marvel", "rivals", "ult", "ults", "ultimate", "ultimates", "ranked", "rank", "ranks",
  "quickplay", "quick play", "competitive", "vanguard", "duelist", "strategist", "tank", "dps", "support",
  "healer", "flex", "dive", "flank", "flanker", "rez", "comp", "lobby", "teamup", "team-up", "team up",
  "bronze", "silver", "gold", "platinum", "diamond", "grandmaster", "celestial", "eternity", "one above all",
  "vibranium", "chrono", "lord", "units", "skin", "skins", "hulk", "iron man", "ironman", "spider-man",
  "spiderman", "black panther", "black widow", "star-lord", "starlord", "rocket raccoon", "rocket", "groot",
  "loki", "luna snow", "luna", "magneto", "storm", "venom", "punisher", "hela", "thor", "scarlet witch",
  "hawkeye", "namor", "psylocke", "jeff the land shark", "jeff", "mantis", "cloak and dagger", "cloak",
  "dagger", "adam warlock", "warlock", "doctor strange", "dr strange", "captain america", "peni parker",
  "peni", "winter soldier", "wolverine", "squirrel girl", "magik", "moon knight", "emma frost", "ultron",
  "invisible woman", "mister fantastic", "mr fantastic", "human torch", "blade", "gambit", "phoenix",
  "angela", "daredevil", "iron fist", "rogue",
];
const PROTECT_PATTERNS = [
  /```[\s\S]*?```/g, /`[^`\n]+`/g, /https?:\/\/\S+/g,
  /<(?:@[!&]?|#|a?:\w+:)\d+>/g, /:\w+:/g,
];
const DEFAULT_SWAPS: [string, string][] = [["marvel", "marbel"], ["rivals", "ribals"]];
const chance = (percent: number) => Math.random() * 100 < percent;
const pick = <T,>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)];
const escapeRegex = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const csv = (s: string) => s.split(",").map(x => x.trim()).filter(Boolean);

function swapsMap() {
  const map = new Map<string, string>(DEFAULT_SWAPS);
  for (const pair of csv(str("customSwaps"))) {
    const [from, to] = pair.split("=").map(x => x.trim());
    if (from && to) map.set(from.toLowerCase(), to);
  }
  return map;
}
function matchCase(from: string, to: string) {
  if (from.length > 1 && from === from.toUpperCase()) return to.toUpperCase();
  if (from[0] === from[0].toUpperCase()) return to[0].toUpperCase() + to.slice(1);
  return to;
}
function wordsRegex() {
  const words = [
    ...(bool("protectMarvelRivals") ? MARVEL_RIVALS : []),
    ...(bool("protectCommonWords") ? COMMON_WORDS : []),
    ...csv(str("protectedWords")),
  ];
  if (!words.length) return null;
  const body = words.sort((a, b) => b.length - a.length).map(escapeRegex).join("|");
  return new RegExp(`\\b(?:${body})\\b`, "gi");
}
function protect(text: string) {
  const saved: string[] = [];
  const stash = (m: string) => `\uE000${saved.push(m) - 1}\uE001`;
  for (const re of PROTECT_PATTERNS) text = text.replace(re, stash);
  const swaps = swapsMap();
  const swapBody = [...swaps.keys()].sort((a, b) => b.length - a.length).map(escapeRegex).join("|");
  if (swapBody) text = text.replace(new RegExp(`\\b(?:${swapBody})\\b`, "gi"), m =>
    stash(matchCase(m, swaps.get(m.toLowerCase())!)));
  if (bool("protectCommonWords")) text = text.replace(SLANG, stash);
  const words = wordsRegex();
  if (words) text = text.replace(words, stash);
  return { text, restore: (s: string) => s.replace(/\uE000(\d+)\uE001/g, (_, i) => saved[Number(i)]) };
}
function uwuOnce(s: string) {
  return s.replace(/[rl]/g, "w").replace(/[RL]/g, "W")
    .replace(/n([aeiou])/g, "ny$1").replace(/N([aeiou])/g, "Ny$1").replace(/N([AEIOU])/g, "NY$1")
    .replace(/ove/g, "uv").replace(/OVE/g, "UV")
    .replace(/!+/g, " uwu!").replace(/\?+/g, " owo?")
    .replace(/\bthe\b/gi, "da").replace(/\byou\b/gi, "u")
    .replace(/\bare\b/gi, "awe").replace(/\bthis\b/gi, "dis")
    .replace(/\bthat\b/gi, "dat").replace(/\blove\b/gi, "wuv")
    .replace(/\breally\b/gi, "weawwy");
}
function uwuify(s: string, intensity: number) {
  const n = Math.max(1, Math.min(3, Math.round(intensity) || 1));
  for (let i = 0; i < n; i++) s = uwuOnce(s);
  return s;
}
function stutter(s: string) {
  const p = num("stutterChance") / 100;
  if (!p) return s;
  return s.replace(/\b([bcdfghjklmnpqrstvwxyz])/gi, (m, c) =>
    Math.random() < p ? `${c}-${c}${c.toLowerCase()}` : m);
}
function hasNothingToSay(text: string) {
  let rest = text;
  for (const re of PROTECT_PATTERNS) rest = rest.replace(re, "");
  return !rest.trim();
}
function decorate(text: string) {
  if (hasNothingToSay(text)) return text;
  const { text: safe, restore } = protect(text);
  let out = restore(stutter(uwuify(safe, num("intensity")))).trimEnd();
  if (bool("addPrefix") && chance(num("prefixChance"))) out = `${pick(DEFAULT_PREFIXES)} ${out}`;
  if (bool("addSuffix") && chance(num("suffixChance"))) {
    const pool = [...DEFAULT_SUFFIXES, ...csv(str("customSuffixes"))];
    out += ` ${pick(pool)}`;
    if (chance(num("doubleSuffixChance"))) out += ` ${pick(pool)}`;
  }
  return out;
}

export default plugin<{ jsonStorage: Settings }>({
  SettingsComponent: UwuifierSettings,
  jsonStorage: { default: DEFAULTS, load: true },
  start({ cleanup, jsonStorage }) {
    settingsCache = jsonStorage.cache as Partial<Settings> | undefined;
    cleanup(jsonStorage.subscribe(() => { settingsCache = jsonStorage.cache as Partial<Settings> | undefined; }));
    cleanup(() => { settingsCache = undefined; });
    cleanup(getModules(withProps("sendMessage", "editMessage"), mod => {
      cleanup(before(mod, "sendMessage", args => {
        const [, message] = args;
        if (bool("autoUwu") && message && typeof message.content === "string" && message.content.trim()) {
          message.content = decorate(message.content);
        }
        return args;
      }));
    }));
  },
});
