import { zip } from "fflate";

// Reserve all user-supplied names first so a generated suffix cannot hide a later input.
export function allocateArchiveNames(paths: string[], existing: string[] = []): string[] {
  const key = (path: string) => path.normalize("NFC").toLowerCase();
  const reserved = new Set(paths.map(key));
  const used = new Set(existing.map(key));
  const counters = new Map<string, number>();
  return paths.map((path) => {
    const id = key(path);
    let name = path;
    if (used.has(id)) {
      const dot = path.lastIndexOf(".");
      const split = dot > path.lastIndexOf("/") + 1 ? dot : path.length;
      let n = counters.get(id) ?? 1;
      do {
        name = path.slice(0, split) + "-" + (++n) + path.slice(split);
      } while (used.has(key(name)) || reserved.has(key(name)));
      counters.set(id, n);
    }
    used.add(key(name));
    return name;
  });
}

export async function packFiles(files: { name: string; blob: Blob }[]) {
  if (!files.length) throw new Error("No files to archive");
  const names = allocateArchiveNames(files.map(({ name }) => name.replace(/[\\/]/g, "_") || "file"));
  const entries: Record<string, Uint8Array> = Object.create(null);
  for (const [i, file] of files.entries()) {
    entries[names[i]] = new Uint8Array(await file.blob.arrayBuffer());
  }
  const bytes = await new Promise<Uint8Array>((resolve, reject) => {
    zip(entries, { level: 6 }, (error, data) => error ? reject(error) : resolve(data));
  });
  return { blob: new Blob([bytes.slice()], { type: "application/zip" }), count: Object.keys(entries).length };
}
