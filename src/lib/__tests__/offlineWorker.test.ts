import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { expect, it, vi } from "vitest";

const script = readFileSync("public/sw.js", "utf8").replace("__WEIBER_VERSION__", "new");

interface WorkerEvent {
  request?: Request;
  respondWith?: (response: Promise<Response>) => void;
  waitUntil: (task: Promise<unknown>) => void;
}

function fixture() {
  const handlers: Record<string, (event: WorkerEvent) => void> = {};
  const self = {
    registration: { scope: "https://example.org/Weiber/" },
    addEventListener: (name: string, callback: (event: WorkerEvent) => void) => { handlers[name] = callback; },
    clients: { claim: vi.fn() }, skipWaiting: vi.fn(),
  };
  const cache = { match: vi.fn(), put: vi.fn(), addAll: vi.fn() };
  const caches = {
    open: vi.fn(async () => cache),
    keys: async () => ["unrelated", "weiber-assets:/:old", "weiber-assets:/Weiber/:old", "weiber-assets:/Weiber/:new"],
    delete: vi.fn(),
  };
  const fetch = vi.fn();
  runInNewContext(script, { self, caches, fetch, URL, Response });
  const dispatch = async (event: string, request?: Request) => {
    const tasks: Promise<unknown>[] = [];
    let response: Promise<Response> | undefined;
    handlers[event]({ request, waitUntil: (task) => tasks.push(task), respondWith: (p) => { response = p; } });
    await Promise.all(tasks);
    return response;
  };
  return { cache, caches, fetch, dispatch };
}

it("installs into the right scope and preserves neighboring caches", async () => {
  const { cache, caches, dispatch } = fixture();
  await dispatch("install");
  expect(caches.open).toHaveBeenCalledWith("weiber-assets:/Weiber/:new");
  expect(cache.addAll).toHaveBeenCalledWith(expect.arrayContaining(["./offline.json"]));
  await dispatch("activate");
  expect(caches.delete).toHaveBeenCalledExactlyOnceWith("weiber-assets:/Weiber/:old");
});

it("replays cached pages offline, falls back to a 503 for missing pages and refreshes when online", async () => {
  const { cache, fetch, dispatch } = fixture();
  const request = new Request("https://example.org/Weiber/tools/image-resize/?test");
  fetch.mockRejectedValue(new Error("Disconnected"));
  cache.match.mockResolvedValueOnce(new Response("saved"));
  expect(await (await dispatch("fetch", request))?.text()).toBe("saved");
  expect((await dispatch("fetch", request))?.status).toBe(503);
  fetch.mockResolvedValueOnce(new Response("online"));
  expect(await (await dispatch("fetch", request))?.text()).toBe("online");
  expect(cache.put).toHaveBeenCalledOnce();
});

it("leaves requests outside the deployment, partial requests and form submissions alone", async () => {
  const { dispatch, fetch } = fixture();
  for (const request of [
    new Request("https://example.org/other/"),
    new Request("https://elsewhere.example/Weiber/"),
    new Request("https://example.org/Weiber/", { headers: { Range: "bytes=0-99" } }),
    new Request("https://example.org/Weiber/", { method: "POST" }),
  ]) expect(await dispatch("fetch", request)).toBeUndefined();
  expect(fetch).not.toHaveBeenCalled();
});

it("shows a scoped recovery page only for uncached offline navigation", async () => {
  const { dispatch, fetch } = fixture();
  fetch.mockRejectedValue(new Error("Disconnected"));
  const request = new Request("https://example.org/Weiber/tools/photo-editor/");
  Object.defineProperty(request, "mode", { value: "navigate" });
  const response = await dispatch("fetch", request);
  expect(response?.status).toBe(503);
  expect(response?.headers.get("Content-Type")).toContain("text/html");
  expect(await response?.text()).toContain('href="/Weiber/settings/#offline"');
});
