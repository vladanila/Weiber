export type ThemePreference = "dark" | "light" | "system";

export interface RecentToolRecord {
  slug: string;
  visitedAt: number;
}

export interface WeiberPrefs {
  theme: ThemePreference;
  favorites: string[];
  preferredNext?: Record<string, string>;
  recentTools: RecentToolRecord[];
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
      favorites: Array.isArray(parsed.favorites)
        ? parsed.favorites.filter((s): s is string => typeof s === "string")
        : DEFAULT_PREFS.favorites,
      preferredNext: Object.fromEntries(
        Object.entries(parsed.preferredNext ?? {}).filter(([, value]) => typeof value === "string")
      ),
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

export function writePrefs(next: WeiberPrefs): void {
  if (typeof window === "undefined") return;
  try {
    const serialized = JSON.stringify(next);
    cachedRaw = serialized;
    cachedPrefs = next;
    window.localStorage.setItem(STORAGE_KEY, serialized);
    window.dispatchEvent(new Event(STORAGE_EVENT));
  } catch {
    // Ignore quota or storage lock errors in restricted contexts.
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
    return window.matchMedia("(prefers-color-scheme: light)").matches
      ? "light"
      : "dark";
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
