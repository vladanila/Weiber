import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DEFAULT_PREFS, readPrefs, writePrefs } from "@/lib/storage";
import {
  MAX_DRAFT, clearDrafts, deleteDraft, draftTools, listDrafts, readDraft, saveDraft, setRecovery, unpack,
} from "@/lib/drafts";
import { getToolBySlug } from "@/data/catalog";

describe("local drafts", () => {
  beforeEach(() => {
    const data = new Map<string, string>();
    const storage = {
      getItem: (key: string) => data.get(key) ?? null,
      setItem: (key: string, value: string) => data.set(key, value),
      removeItem: (key: string) => data.delete(key),
    };
    vi.stubGlobal("window", Object.assign(new EventTarget(), { localStorage: storage }));
    vi.stubGlobal("localStorage", storage);
    writePrefs(DEFAULT_PREFS);
  });
  afterEach(() => vi.unstubAllGlobals());
  const slug = "word-counter";
  it("is off by default and cannot start while history is off", () => {
    expect(saveDraft(slug, "old", null, {text:"hello"}).status).toBe("disabled");
    writePrefs({ ...DEFAULT_PREFS, rememberRecents: false });
    expect(setRecovery(true)).toBe(false);
    expect(readDraft(slug)).toBeNull();
  });
  it("rejects unknown scopes and avoids saving generators and credentials", () => {
    setRecovery(true);
    for (const name of draftTools.filter((name) => name !== "workflows")) expect(getToolBySlug(name)).toBeDefined();
    for (const name of ["invalid", "password-generator", "jwt-decoder", "totp-generator"]) {
      expect(saveDraft(name, readPrefs().recovery!, null, {}).status).toBe("disabled");
    }
  });
  it("recovers Unicode text, guards competing tabs and never includes content in the list", () => {
    setRecovery(true);
    const id = readPrefs().recovery!;
    const data = { text: "নমস্কাৰ 0012" };
    const first = saveDraft(slug, id, null, data);
    expect(first.status).toBe("saved");
    expect(saveDraft(slug, id, null, {}).status).toBe("conflict");
    expect(unpack(readDraft(slug), id)?.value).toEqual(data);
    expect(listDrafts()).toEqual([{scope: slug, savedAt: expect.any(Number)}]);
    expect(deleteDraft(slug)).toBe(true);
    expect(saveDraft(slug, id, first.raw!, data).status).toBe("conflict");
    expect(listDrafts()).toEqual([]);
  });
  it("rejects damaged, stale and oversized entries without losing a good draft", () => {
    setRecovery(true);
    const id = readPrefs().recovery!;
    const first = saveDraft(slug, id, null, {text:"old"});
    expect(unpack("{", id)).toBeNull();
    expect(unpack(first.raw!, "wrong")).toBeNull();
    expect(saveDraft(slug, id, first.raw!, {text:"💡".repeat(MAX_DRAFT / 3)}).status).toBe("too-large");
    expect(readDraft(slug)).toBe(first.raw);
    vi.spyOn(localStorage, "setItem").mockImplementationOnce(() => { throw new Error("full"); });
    expect(saveDraft(slug, id, first.raw!, {text:"new"}).status).toBe("failed");
    expect(readDraft(slug)).toBe(first.raw);
  });
  it("removes all copies on opt out and prevents delayed saves after re-enabling", () => {
    setRecovery(true);
    const id = readPrefs().recovery!;
    for (const scope of draftTools) saveDraft(scope, id, null, { a: 1 });
    expect(listDrafts()).toHaveLength(draftTools.length);
    expect(setRecovery(false)).toBe(true);
    expect(draftTools.every((name) => !readDraft(name))).toBe(true);
    setRecovery(true);
    expect(saveDraft(slug, id, null, {}).status).toBe("disabled");
    expect(clearDrafts()).toBe(true);
  });
});
