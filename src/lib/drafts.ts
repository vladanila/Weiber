import { getToolBySlug } from "@/data/catalog";
import { readPrefs, writePrefs } from "./storage";

// Only editors with an explicit serializer can opt in. Never introspect the DOM.
export const draftTools = [
  "workflows", "word-counter", "text-transform", "text-replace", "text-compare", "diff-checker",
  "markdown-studio", "json-formatter", "csv-studio", "sql-formatter", "photo-editor", "image-crop",
  "image-resize", "image-compress", "pdf-compress", "audio-convert",
];
const prefix = "weiber:draft:v1:";
const changed = "weiber:drafts-updated";
export const MAX_DRAFT = 128 * 1024;

export function draftTitle(scope: string) {
  return scope === "workflows" ? "Workflows" : getToolBySlug(scope)?.name ?? scope;
}

export function subscribeDrafts(refresh: () => void) {
  const external = (event: StorageEvent) => {
    if (event.key === null || event.key.startsWith(prefix)) refresh();
  };
  window.addEventListener(changed, refresh);
  window.addEventListener("storage", external);
  return () => {
    window.removeEventListener(changed, refresh);
    window.removeEventListener("storage", external);
  };
}

export function unpack(raw: string | null, generation: string) {
  if (!raw || raw.length > MAX_DRAFT + 256) return null;
  try {
    const data = JSON.parse(raw);
    if (data?.generation !== generation || !Number.isSafeInteger(data.savedAt) ||
        data.savedAt < 1 || data.savedAt > 8640000000000000 || !data.value) return null;
    return { savedAt: data.savedAt as number, value: data.value as unknown };
  } catch {
    return null;
  }
}

export function readDraft(scope: string) {
  try { return localStorage.getItem(prefix + scope); } catch { return null; }
}

export function listDrafts() {
  const { rememberRecents, recovery } = readPrefs();
  if (!recovery || !rememberRecents) return [];
  return draftTools.flatMap((scope) => {
    const item = unpack(readDraft(scope), recovery);
    return item ? [{ scope, savedAt: item.savedAt }] : [];
  }).sort((a, b) => b.savedAt - a.savedAt);
}

export function deleteDraft(scope: string) {
  try {
    localStorage.removeItem(prefix + scope);
    window.dispatchEvent(new Event(changed));
    return true;
  } catch { return false; }
}

export function clearDrafts() {
  try {
    for (const scope of draftTools) localStorage.removeItem(prefix + scope);
    window.dispatchEvent(new Event(changed));
    return true;
  } catch { return false; }
}

export function setRecovery(enabled: boolean) {
  const prefs = readPrefs();
  if (enabled && !prefs.rememberRecents) return false;
  if (!writePrefs({ ...prefs, recovery: enabled ? crypto.randomUUID() : undefined })) return false;
  return enabled || clearDrafts();
}

type SaveResult = "disabled" | "too-large" | "failed" | "conflict" | "saved";
export function saveDraft(scope: string, generation: string, previous: string | null, value: unknown):
  { status: SaveResult; raw?: string } {
  const prefs = readPrefs();
  if (!generation || !draftTools.includes(scope) || !prefs.rememberRecents || prefs.recovery !== generation) {
    return { status: "disabled" };
  }
  try {
    if (localStorage.getItem(prefix + scope) !== previous) return { status: "conflict" };
    if (value && typeof value === "object" && Object.values(value).some((field) =>
      typeof field === "string" && field.length > MAX_DRAFT)) return { status: "too-large" };
    const payload = JSON.stringify(value);
    if (payload.length > MAX_DRAFT || new Blob([payload]).size > MAX_DRAFT) return { status: "too-large" };
    const raw = JSON.stringify({ generation, savedAt: Date.now(), value });
    localStorage.setItem(prefix + scope, raw);
    window.dispatchEvent(new Event(changed));
    return { status: "saved", raw };
  } catch { return { status: "failed" }; }
}
