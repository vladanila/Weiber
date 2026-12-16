export interface OfflineAsset {
  path: string;
  size: number;
}

export function offlineSelection(assets: OfflineAsset[], pinned: string[]) {
  const wanted = new Set(pinned);
  return assets.filter(({ path }) => {
    const match = path.match(/^\.\/tools\/([^/]+)\//);
    return !match || match[1].startsWith("__next") || wanted.has(match[1]);
  });
}

export async function getOfflinePlan(pins: string[]) {
  if (!("serviceWorker" in navigator) || !("caches" in window)) throw new Error("Offline storage unavailable");
  const base = process.env.NEXT_PUBLIC_BASE_PATH?.trim() || "";
  const root = new URL(base + "/", location.origin);
  const info = await fetch(new URL("offline.json", root), { cache: "no-cache" });
  if (!info.ok) throw new Error("Cannot load the offline asset list");
  const { assets, version }: { assets: OfflineAsset[]; version: string } = await info.json();
  const selected = offlineSelection(assets, pins);
  const urls = selected.map(({ path }) => new URL(path, root).href);
  const cache = await caches.open("weiber-assets:" + root.pathname + ":" + version);
  const saved = new Set((await cache.keys()).map((req) => req.url));
  const missing = urls.filter((url) => !saved.has(url));
  return { cache, missing, bytes: selected.reduce((sum, file) => sum + file.size, 0) };
}
