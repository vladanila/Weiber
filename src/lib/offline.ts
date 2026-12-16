export interface OfflineAsset {
  path: string;
  size: number;
}

function owner(path: string) {
  const slug = path.match(/^\.\/tools\/([^/]+)\//)?.[1];
  return slug?.startsWith("__next") ? undefined : slug;
}

export function offlineSelection<T extends OfflineAsset>(assets: T[], pinned: string[]) {
  const wanted = new Set(pinned);
  return assets.filter(({ path }) => {
    const slug = owner(path);
    return !slug || wanted.has(slug);
  });
}

export function planAssets(assets: OfflineAsset[], root: URL, cached: Set<string>) {
  const totals = new Map<string, { ready: boolean; entry: boolean }>();
  const files = assets.map(({ path, size }) => {
    const url = new URL(path, root);
    if (typeof path !== "string" || !path.startsWith("./") || url.origin !== root.origin ||
      !url.pathname.startsWith(root.pathname) || url.search || url.hash || !Number.isSafeInteger(size) || size < 0) {
      throw new Error("Invalid asset list");
    }
    const slug = owner(path) ?? "";
    const saved = cached.has(url.href);
    const group = totals.get(slug) ?? { ready: true, entry: false };
    group.ready &&= saved;
    group.entry ||= path === (slug ? "./tools/" + slug + "/" : "./");
    totals.set(slug, group);
    return { path, size, url: url.href, saved };
  });
  const shared = totals.get("");
  if (!shared?.entry) throw new Error("Missing app entry");
  const ready = [...totals].filter(([slug, item]) => slug && shared.ready && item.entry && item.ready)
    .map(([slug]) => slug);
  const plan = (chosen: typeof files) => {
    const remaining = chosen.filter((file) => !file.saved);
    return {
      missing: remaining.map((file) => file.url),
      bytes: remaining.reduce((sum, file) => sum + file.size, 0),
    };
  };
  return {
    ready, shared: shared.ready,
    stored: files.reduce((sum, file) => sum + (file.saved ? file.size : 0), 0),
    all: plan(files),
    pinned: (pins: string[]) => plan(offlineSelection(files, pins)),
  };
}

export async function getOfflinePlan() {
  if (!("serviceWorker" in navigator) || !("caches" in window)) throw new Error("Offline storage unavailable");
  const base = process.env.NEXT_PUBLIC_BASE_PATH?.trim() || "";
  const root = new URL(base + "/", location.origin);
  const info = await fetch(new URL("offline.json", root), { cache: "no-cache" });
  if (!info.ok) throw new Error("Cannot load the offline asset list");
  const { assets, version }: { assets: OfflineAsset[]; version: string } = await info.json();
  if (!/^[a-f0-9]{16}$/.test(version) || !Array.isArray(assets)) throw new Error("Invalid offline manifest");
  const name = "weiber-assets:" + root.pathname + ":" + version;
  const cache = await caches.open(name);
  const saved = new Set((await cache.keys()).map((req) => req.url));
  return { cache, name, ...planAssets(assets, root, saved) };
}

export async function saveAssets(cache: Pick<Cache, "addAll">, missing: string[], signal: AbortSignal,
  progress: (count: number) => void) {
  // Each completed group stays usable on cancellation or network failure.
  for (let i = 0; i < missing.length && !signal.aborted; i += 8) {
    const chunk = missing.slice(i, i + 8);
    await cache.addAll(chunk);
    progress(i + chunk.length);
  }
}
