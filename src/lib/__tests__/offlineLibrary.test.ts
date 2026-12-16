import { describe, expect, it, vi } from "vitest";
import { planAssets, saveAssets } from "@/lib/offline";
import { buildWorkflow, readWorkspace } from "@/lib/workflow";
import manifest from "@/app/manifest";

const root = new URL("https://example.org/Weiber/");
const paths = ["./", "./categories/pdf/", "./tools/__next.tools/__PAGE__.txt", "./workflows/",
  "./tools/a/", "./tools/a/index.txt", "./tools/b/", "./tools/b/index.txt"];
const assets = paths.map((path) => ({path, size: 4}));
const urls = paths.map((p) => new URL(p, root).href);

describe("offline library", () => {
  it("requires all dependencies and the route before marking a tool available", () => {
    const result = planAssets(assets, root, new Set(urls.slice(0, 7)));
    expect(result.ready).toEqual(["a"]);
    expect(result.all).toEqual({missing: [urls[7]], bytes: 4});
    expect(result.stored).toBe(28);
    expect(result.pinned(["a"]).missing).toEqual([]);
    expect(result.pinned(["b"]).missing).toEqual([urls[7]]);
    const partial = planAssets(assets, root, new Set(urls.slice(2)));
    expect(partial.ready).toEqual([]);
    expect(partial.pinned([]).missing).toEqual(urls.slice(0, 2));
  });
  it("rejects invalid entries outside the release", () => {
    for (const path of ["./../outside", "other", "https://example.com/", "./?q", "./#other"]) {
      expect(() => planAssets([...assets, {path, size: 4}], root, new Set())).toThrow();
    }
  });
  it("stops between groups and resumes using only missing assets", async () => {
    const controller = new AbortController();
    const addAll = vi.fn(async () => { controller.abort(); });
    const progress = vi.fn();
    await saveAssets({addAll}, [...urls, ...urls], controller.signal, progress);
    expect(addAll).toHaveBeenCalledExactlyOnceWith(urls);
    expect(progress).toHaveBeenCalledExactlyOnceWith(8);
    const remaining = planAssets(assets, root, new Set(urls.slice(0, 7))).all.missing;
    await saveAssets({addAll}, remaining, new AbortController().signal, progress);
    expect(addAll).toHaveBeenLastCalledWith([urls[7]]);
  });
  it("does not count failed downloads as complete", async () => {
    const progress = vi.fn();
    await expect(saveAssets({addAll: async () => {throw Error("offline");}}, urls,
      new AbortController().signal, progress)).rejects.toThrow("offline");
    expect(progress).not.toHaveBeenCalled();
  });
  it("scopes installation and shortcuts to the deployment", () => {
    const app = manifest();
    expect(app.scope).toBe(app.start_url);
    expect(app.shortcuts?.map((item) => item.url)).toEqual(["tools/", "workflows/", "recent/"].map((path) => app.scope + path));
    expect(app.icons?.map((item) => item.sizes)).toEqual(expect.arrayContaining(["192x192", "512x512"]));
  });
});
it("restores validated workflow families without importing files or stale results", () => {
  const flow = buildWorkflow("image");
  const drafts = { pdf: buildWorkflow("pdf") };
  expect(readWorkspace({flow, drafts, queues: { image: ["source"] }, results: [1]})).toEqual({flow, drafts});
  expect(readWorkspace({flow, drafts: { csv: drafts.pdf }})).toBeNull();
  expect(readWorkspace({drafts: {}, flow: {family: "pdf", steps: [{action: "unknown"}]} })).toBeNull();
});
