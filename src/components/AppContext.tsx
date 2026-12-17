"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { paletteFor } from "@/lib/palettes";
import { accentPalette } from "@/lib/personalisation";
import { getToolBySlug } from "@/data/catalog";
import {
  DEFAULT_PREFS,
  STORAGE_KEY,
  getServerPrefsSnapshot,
  readPrefs,
  resolveTheme,
  subscribePrefs,
  writePrefs,
  type ThemePreference,
  type WeiberPrefs,
} from "@/lib/storage";
import { clearDrafts } from "@/lib/drafts";
import { clearVaultFiles, saveRecentFile } from "@/lib/vault";
import type {
  StagedInputPayload,
  ToastItem,
  ToastTone,
} from "@/tools/types";

interface AppContextValue {
  prefs: WeiberPrefs;
  resolvedTheme: "dark" | "light";
  setTheme: (theme: ThemePreference) => void;
  toggleTheme: () => void;
  toggleFavorite: (slug: string) => void;
  recordToolVisit: (slug: string) => void;
  setRememberRecents: (enabled: boolean) => void;
  setKeepLocalCopies: (enabled: boolean) => void;
  clearRecents: () => void;
  eraseAllData: () => void;
  searchOpen: boolean;
  setSearchOpen: (open: boolean) => void;
  toasts: ToastItem[];
  notify: (message: string, tone?: ToastTone) => void;
  dismissToast: (id: string) => void;
  stagedInput: StagedInputPayload | null;
  stageFileInput: (file: File, toolSlug: string) => void;
  recordRecentFile: (file: File, toolSlug?: string) => void;
  stageTextInput: (text: string, targetSlug: string, label?: string) => void;
  clearStagedInput: (id?: string) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

function subscribeSystemTheme(callback: () => void): () => void {
  if (typeof window === "undefined" || !window.matchMedia) return () => {};
  const mql = window.matchMedia("(prefers-color-scheme: dark)");
  mql.addEventListener("change", callback);
  return () => mql.removeEventListener("change", callback);
}

function getSystemTheme() {
  return resolveTheme("system");
}

function getServerTheme() {
  return "light" as const;
}

export function AppProvider({ children }: { children: ReactNode }) {
  const savedPrefs = useSyncExternalStore(subscribePrefs, readPrefs, getServerPrefsSnapshot);
  const [sessionTheme, setSessionTheme] = useState<ThemePreference>();
  const prefs = useMemo(() => sessionTheme ? { ...savedPrefs, theme: sessionTheme } : savedPrefs,
    [savedPrefs, sessionTheme]);
  const systemTheme = useSyncExternalStore(subscribeSystemTheme, getSystemTheme, getServerTheme);
  const [searchOpen, setSearchOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [stagedInput, setStagedInput] = useState<StagedInputPayload | null>(null);
  const toastTimersRef = useRef<Map<string, number>>(new Map());

  const resolvedTheme = prefs.theme === "system" ? systemTheme : prefs.theme;

  useLayoutEffect(() => {
    // During hydration the server snapshot is light. Keep the saved theme until React catches up.
    const current = readPrefs();
    const theme = resolveTheme(sessionTheme ?? current.theme);
    const root = document.documentElement;
    root.dataset.theme = theme;
    const preset = paletteFor(current.palette);
    const match = preset?.mode === theme && preset.name !== "Classic" ? preset : undefined;
    if (match) {
      root.dataset.palette = match.name;
      root.style.setProperty("--paper", match.canvas);
      root.style.setProperty("--tone", match.surface);
    } else {
      delete root.dataset.palette;
      root.style.removeProperty("--paper");
      root.style.removeProperty("--tone");
    }
    const chrome = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
    if (chrome) chrome.content = match?.canvas ?? (theme === "dark" ? "#0b0d10" : "#ffffff");
    root.toggleAttribute("data-compact", !!current.compact);
    root.toggleAttribute("data-minimal-home", !!current.minimalHome);
    const accent = accentPalette(current.accent, theme === "dark");
    if (accent) root.style.setProperty("--custom-accent", accent);
    else root.style.removeProperty("--custom-accent");
    root.toggleAttribute("data-custom-accent", !!accent);
  }, [prefs.palette, prefs.accent, prefs.compact, prefs.minimalHome, resolvedTheme, sessionTheme]);

  useEffect(() => {
    // Keep the pre-paint preference until the client snapshot is ready.
    document.documentElement.toggleAttribute("data-reduce-motion", readPrefs().reduceMotion === true);
  }, [prefs.reduceMotion]);

  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    const basePath = process.env.NEXT_PUBLIC_BASE_PATH?.trim() || "";
    void navigator.serviceWorker.register(`${basePath}/sw.js`).catch(() => {});
  }, []);

  useEffect(() => {
    const timers = toastTimersRef.current;
    return () => {
      for (const timer of timers.values()) {
        window.clearTimeout(timer);
      }
      timers.clear();
    };
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.isComposing || document.querySelector('dialog[open], [role="dialog"]')) return;
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
        return;
      }
      if (e.key === "/" && !e.metaKey && !e.ctrlKey && !e.altKey) {
        const active = document.activeElement;
        const isTyping =
          active &&
          (active.tagName === "INPUT" ||
            active.tagName === "TEXTAREA" ||
            active.tagName === "SELECT" ||
            (active instanceof HTMLElement && active.isContentEditable));
        if (!isTyping) {
          e.preventDefault();
          setSearchOpen(true);
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const dismissToast = useCallback((id: string) => {
    const timer = toastTimersRef.current.get(id);
    if (timer) {
      window.clearTimeout(timer);
      toastTimersRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const notify = useCallback(
    (message: string, tone: ToastTone = "info") => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-3), { id, message, tone }]);
      const timer = window.setTimeout(() => {
        toastTimersRef.current.delete(id);
        setToasts((prev) => prev.filter((item) => item.id !== id));
      }, 2600);
      toastTimersRef.current.set(id, timer);
    },
    []
  );

  const setTheme = useCallback(
    (theme: ThemePreference) => {
      if (!writePrefs({ ...readPrefs(), theme })) {
        setSessionTheme(theme);
        notify("Theme changed for this tab. Browser storage is unavailable.", "warn");
        return;
      }
      setSessionTheme(undefined);
      notify(
        theme === "system"
          ? "Theme synced to OS preference"
          : `Switched to ${theme === "light" ? "Light" : "Dark"}`,
        "info"
      );
    },
    [notify]
  );

  const toggleTheme = useCallback(() => {
    setTheme(resolvedTheme === "light" ? "dark" : "light");
  }, [resolvedTheme, setTheme]);

  const toggleFavorite = useCallback(
    (slug: string) => {
      const current = readPrefs();
      const exists = current.favorites.includes(slug);
      const nextFavs = exists
        ? current.favorites.filter((item) => item !== slug)
        : [slug, ...current.favorites];
      if (!writePrefs({ ...current, favorites: nextFavs })) {
        notify("Could not save pinned tools in this browser", "warn");
        return;
      }
      const toolName = getToolBySlug(slug)?.name ?? slug;
      notify(
        exists ? `Unpinned ${toolName}` : `Pinned ${toolName}`,
        exists ? "info" : "success"
      );
    },
    [notify]
  );

  const recordToolVisit = useCallback((slug: string) => {
    const current = readPrefs();
    if (!current.rememberRecents) return;
    const latest = current.recentTools[0];
    if (latest && latest.slug === slug && Date.now() - latest.visitedAt < 2000) {
      return;
    }
    const filtered = current.recentTools.filter((item) => item.slug !== slug);
    const previous = current.recentTools.find(item => item.slug === slug);
    const visits = previous && Number.isSafeInteger(previous.visits) ? previous.visits! + 1 : previous ? 2 : 1;
    const nextRecents = [{ slug, visits, visitedAt: Date.now() }, ...filtered].slice(
      0,
      20
    );
    writePrefs({ ...current, recentTools: nextRecents });
  }, []);

  const setRememberRecents = useCallback(
    (rememberRecents: boolean) => {
      const current = readPrefs();
      if (!writePrefs({
        ...current,
        rememberRecents,
        recovery: rememberRecents ? current.recovery : undefined,
        searchedTools: rememberRecents ? current.searchedTools : [],
        recentTools: rememberRecents ? current.recentTools : [],
      })) {
        notify("Could not update history settings", "warn");
        return;
      }
      if (!rememberRecents) {
        if (!clearDrafts()) notify("Could not delete drafts. Check browser storage.", "warn");
        void clearVaultFiles();
      }
      notify(
        rememberRecents ? "Recent tracking enabled" : "Recent tracking paused",
        "info"
      );
    },
    [notify]
  );

  const setKeepLocalCopies = useCallback(
    (keepLocalCopies: boolean) => {
      const current = readPrefs();
      writePrefs({ ...current, keepLocalCopies });
      notify(
        keepLocalCopies
          ? "Local IndexedDB file caching enabled (max 25 MB)"
          : "Local file caching disabled",
        "info"
      );
    },
    [notify]
  );

  const clearRecents = useCallback(() => {
    const current = readPrefs();
    if (!writePrefs({ ...current, searchedTools: [], recentTools: [], recovery: current.recovery ? crypto.randomUUID() : undefined })) {
      notify("Could not clear local history", "warn");
      return;
    }
    if (!clearDrafts()) notify("Could not clear local drafts", "warn");
    void clearVaultFiles();
    notify("History, drafts and file vault cleared", "info");
  }, [notify]);

  const eraseAllData = useCallback(() => {
    if (typeof window !== "undefined") {
      try {
        window.localStorage.removeItem(STORAGE_KEY);
      } catch {
        // Ignore locked storage
      }
    }
    setSessionTheme(undefined);
    writePrefs(DEFAULT_PREFS);
    if (!clearDrafts()) notify("Could not clear local drafts", "warn");
    void clearVaultFiles();
    setStagedInput(null);
    notify("All local preferences & vault data reset", "warn");
  }, [notify]);

  const recordRecentFile = useCallback((file: File, toolSlug?: string) => {
    const current = readPrefs();
    if (current.rememberRecents) {
      void saveRecentFile(file, {
        toolSlug,
        keepCopy: current.keepLocalCopies,
      });
    }
  }, []);

  const stageFileInput = useCallback((file: File, toolSlug: string) => {
    const payload: StagedInputPayload = {
      id: crypto.randomUUID(),
      targetSlug: toolSlug,
      mode: "file",
      file,
      name: file.name,
      mime: file.type || "application/octet-stream",
      size: file.size,
      createdAt: Date.now(),
    };
    setStagedInput(payload);
    if (toolSlug !== "workflows") recordRecentFile(file, toolSlug);
  }, [recordRecentFile]);

  const stageTextInput = useCallback((text: string, targetSlug: string, label = "Pasted snippet") => {
    const bytes = new Blob([text]).size;
    setStagedInput({
      id: crypto.randomUUID(),
      targetSlug,
      mode: "text",
      text,
      name: label,
      mime: "text/plain",
      size: bytes,
      createdAt: Date.now(),
    });
  }, []);

  const clearStagedInput = useCallback((id?: string) => {
    setStagedInput((current) => !id || current?.id === id ? null : current);
  }, []);

  const value = useMemo<AppContextValue>(
    () => ({
      prefs,
      resolvedTheme,
      setTheme,
      toggleTheme,
      toggleFavorite,
      recordToolVisit,
      setRememberRecents,
      setKeepLocalCopies,
      clearRecents,
      eraseAllData,
      searchOpen,
      setSearchOpen,
      toasts,
      notify,
      dismissToast,
      stagedInput,
      stageFileInput,
      recordRecentFile,
      stageTextInput,
      clearStagedInput,
    }),
    [
      prefs,
      resolvedTheme,
      setTheme,
      toggleTheme,
      toggleFavorite,
      recordToolVisit,
      setRememberRecents,
      setKeepLocalCopies,
      clearRecents,
      eraseAllData,
      searchOpen,
      toasts,
      notify,
      dismissToast,
      stagedInput,
      stageFileInput,
      recordRecentFile,
      stageTextInput,
      clearStagedInput,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error("useApp must be used inside AppProvider");
  }
  return ctx;
}
