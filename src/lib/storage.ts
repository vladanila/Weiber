import { paletteFor } from "./palettes";
import { parseAccent } from "./personalisation";
import { parseLayouts, type PanelLayout } from "./workspace";

export type ThemePreference = "dark" | "light" | "system";

export interface RecentToolRecord {
  slug: string;
  visitedAt: number;
  visits?: number;
}

export type Shelf = "personal" | "pinned" | "recent" | "popular";

export interface WeiberPrefs {
  recovery?: string;
  homeShelf?: Shelf;
  minimalHome?: boolean;
  compact?: boolean;
  listView?: boolean;
  rotateArt?: boolean;
  palette?: string;
  accent?: string;
  hideToolRail?: boolean;
  reduceMotion?: boolean;
  layouts?: Record<string, PanelLayout>;
  theme: ThemePreference;
  favorites: string[];
  preferredNext?: Record<string, string>;
  presets?: { scope: string; name: string; value: string }[];
  recentTools: RecentToolRecord[];
  searchedTools?: string[];
  rememberRecents: boolean;
  keepLocalCopies: boolean;
}

export const STORAGE_KEY = "weiber:prefs:v1";
const STORAGE_EVENT = "weiber:prefs-updated";

export const DEFAULT_PREFS: WeiberPrefs = {
  theme: "light",
  favorites: ["image-compress", "pdf-studio"],
  recentTools: [],
  rememberRecents: true,
  keepLocalCopies: false,
};

let cachedRaw: string | null = null;
let cachedPrefs: WeiberPrefs = DEFAULT_PREFS;

export function readPrefs(): WeiberPrefs {
  if (typeof window === "undefined") {
    return DEFAULT_PREFS;
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === cachedRaw) {
      return cachedPrefs;
    }
    cachedRaw = raw;
    if (!raw) {
      cachedPrefs = DEFAULT_PREFS;
      return cachedPrefs;
    }
    const parsed = JSON.parse(raw) as Partial<WeiberPrefs>;
    cachedPrefs = {
      theme:
        parsed.theme === "light" ||
        parsed.theme === "dark" ||
        parsed.theme === "system"
          ? parsed.theme
          : DEFAULT_PREFS.theme,
      recovery: typeof parsed.recovery === "string" && parsed.rememberRecents === true ? parsed.recovery : undefined,
      homeShelf: parsed.homeShelf === "pinned" || parsed.homeShelf === "recent" || parsed.homeShelf === "popular"
        ? parsed.homeShelf : "personal",
      minimalHome: parsed.minimalHome === true,
      compact: parsed.compact === true,
      listView: parsed.listView === true,
      rotateArt: parsed.rotateArt === true,
      palette: paletteFor(parsed.palette)?.name,
      accent: parseAccent(parsed.accent),
      hideToolRail: parsed.hideToolRail === true,
      reduceMotion: parsed.reduceMotion === true,
      layouts: parseLayouts(parsed.layouts),
      favorites: Array.isArray(parsed.favorites)
        ? parsed.favorites.filter((s): s is string => typeof s === "string")
        : DEFAULT_PREFS.favorites,
      preferredNext: Object.fromEntries(
        Object.entries(parsed.preferredNext ?? {}).filter(([, value]) => typeof value === "string")
      ),
      presets: Array.isArray(parsed.presets) ? parsed.presets.filter((p) =>
        p && typeof p.scope === "string" && typeof p.name === "string" && typeof p.value === "string"
      ) : [],
      searchedTools: parsed.rememberRecents !== false && Array.isArray(parsed.searchedTools)
        ? parsed.searchedTools.filter((slug): slug is string => typeof slug === "string").slice(0, 4) : [],
      recentTools: Array.isArray(parsed.recentTools)
        ? parsed.recentTools.filter(
            (r): r is RecentToolRecord =>
              Boolean(r) &&
              typeof r.slug === "string" &&
              typeof r.visitedAt === "number"
          )
        : DEFAULT_PREFS.recentTools,
      rememberRecents:
        typeof parsed.rememberRecents === "boolean"
          ? parsed.rememberRecents
          : DEFAULT_PREFS.rememberRecents,
      keepLocalCopies:
        typeof parsed.keepLocalCopies === "boolean"
          ? parsed.keepLocalCopies
          : DEFAULT_PREFS.keepLocalCopies,
    };
    return cachedPrefs;
  } catch {
    cachedPrefs = DEFAULT_PREFS;
    return cachedPrefs;
  }
}

export function writePrefs(next: WeiberPrefs): boolean {
  if (typeof window === "undefined") return false;
  try {
    const serialized = JSON.stringify(next);
    window.localStorage.setItem(STORAGE_KEY, serialized);
    cachedRaw = serialized;
    cachedPrefs = next;
    window.dispatchEvent(new Event(STORAGE_EVENT));
    return true;
  } catch {
    return false;
  }
}

export function subscribePrefs(callback: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const onStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY || e.key === null) callback();
  };
  window.addEventListener("storage", onStorage);
  window.addEventListener(STORAGE_EVENT, callback);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(STORAGE_EVENT, callback);
  };
}

export function getServerPrefsSnapshot(): WeiberPrefs {
  return DEFAULT_PREFS;
}

export function resolveTheme(pref: ThemePreference): "dark" | "light" {
  if (pref === "light" || pref === "dark") return pref;
  if (typeof window !== "undefined" && window.matchMedia) {
    return window.matchMedia("(prefers-color-scheme: dark)").matches
      ? "dark"
      : "light";
  }
  return "light";
}

export function estimateStorageBytes(): number {
  if (typeof window === "undefined") return 0;
  try {
    let total = 0;
    for (let i = 0; i < window.localStorage.length; i++) {
      const k = window.localStorage.key(i);
      if (!k || !k.startsWith("weiber:")) continue;
      const v = window.localStorage.getItem(k) ?? "";
      total += new Blob([k, v]).size;
    }
    return total;
  } catch {
    return 0;
  }
}
