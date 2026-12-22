"use client";

import { ProgressButton } from "@/components/MotionControls";

import { useCallback, useEffect, useRef, useState } from "react";
import { getOfflinePlan, saveAssets } from "@/lib/offline";
import { formatBytes, TOOLS } from "@/data/catalog";
import { StudioLink } from "./StudioLink";
import { useOnline } from "./Desktop";
import styles from "./Recovery.module.css";

export function OfflineSettings({ pins }: { pins: string[] }) {
  const [library, setLibrary] = useState<Awaited<ReturnType<typeof getOfflinePlan>> | null>(null);
  const [mode, setMode] = useState<"pinned" | "all">("pinned");
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [status, setStatus] = useState("Checking offline storage…");
  const [controlled, setControlled] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const online = useOnline();
  const job = useRef<AbortController | null>(null);
  const revision = useRef({ id: 0 });
  const selectedPins = pins.filter((slug) => TOOLS.some((tool) => tool.slug === slug));
  const plan = mode === "pinned" ? library?.pinned(selectedPins) : library?.all;
  const ready = TOOLS.filter((tool) => library?.ready.includes(tool.slug));
  const check = useCallback(async (message = "") => {
    const id = ++revision.current.id;
    try {
      const next = await getOfflinePlan();
      if (id !== revision.current.id) return;
      setControlled(!!navigator.serviceWorker.controller);
      setLibrary(next);
      setStatus(message);
    } catch {
      if (id === revision.current.id) setStatus(message || "Offline storage unavailable. Check browser storage and try again online.");
    }
  }, []);
  useEffect(() => {
    const request = revision.current;
    const refresh = () => { if (!job.current) void check(); };
    refresh();
    navigator.serviceWorker?.addEventListener("controllerchange", refresh);
    return () => {
      request.id++;
      job.current?.abort();
      navigator.serviceWorker?.removeEventListener("controllerchange", refresh);
    };
  }, [check, online]);

  async function save() {
    if (job.current) return;
    const controller = new AbortController();
    job.current = controller;
    setProgress({ done: 0, total: plan?.missing.length ?? 0 });
    setStatus("");
    setConfirm(false);
    try {
      const before = await getOfflinePlan();
      const { missing } = mode === "all" ? before.all : before.pinned(selectedPins);
      await saveAssets(before.cache, missing, controller.signal, (done) => setProgress({ done, total: missing.length }));
      await check(controller.signal.aborted ? "Stopped. Save again to finish the remaining resources." : "");
    } catch {
      await check("Download interrupted. Check your connection and storage, then save again to resume.");
    } finally {
      job.current = null;
      setProgress(null);
    }
  }

  async function clear() {
    if (job.current || !library) return;
    setConfirm(false);
    try {
      await caches.delete(library.name);
      await check("Offline library removed. Visited pages can be cached again.");
    } catch { setStatus("Could not remove offline resources."); }
  }

  return (
    <section className={styles.panel} id="offline">
      <h2>Offline library</h2>
      <p>Save Weiber, Workflows and all categories with your choice of tools. Only app resources are downloaded. Check again after updates or if your browser frees space.</p>
      <div className={styles.actions} role="group" aria-label="Offline selection">
        <button disabled={!!progress} aria-pressed={mode === "pinned"} onClick={() => setMode("pinned")}>Pinned ({selectedPins.length})</button>
        <button disabled={!!progress} aria-pressed={mode === "all"} onClick={() => setMode("all")}>All tools ({TOOLS.length})</button>
      </div>
      {library && plan && <p>{formatBytes(library.stored)} cached · {formatBytes(plan.bytes)} left to download</p>}
      {progress && <progress className="w-full accent-[var(--accent)]" aria-label="Download progress" max={progress.total || 1} value={progress.done} />}
      <p role="status">{progress ? (progress.total === progress.done ? "Verifying download…" : `Saving resources · ${progress.done} of ${progress.total}`) :
        status || (!controlled ? "Reload this page to finish setting up offline access." :
        !plan?.missing.length ? "Selection ready offline." : online ? "Save before disconnecting." : "Reconnect to download missing resources.")}</p>
      <div className={styles.actions}>
        {confirm ? <>
            <button onClick={clear}>Remove offline library</button>
            <button onClick={() => setConfirm(false)}>Cancel</button>
          </> : <>
            <ProgressButton className="wb-offline-save" disabled={!online || !plan?.missing.length} run={save}
              fraction={progress && progress.total ? progress.done / progress.total : undefined}
              label={progress ? progress.done === progress.total ? "Verifying…" : "Saving " + Math.floor(100 * progress.done / progress.total) + "%" : ""}>
              {mode === "all" ? "Save all tools offline" : selectedPins.length ? "Save pinned tools offline" : "Save app offline"}
            </ProgressButton>
            {progress ? <button onClick={() => job.current?.abort()}>Stop download</button> : <>
              <button onClick={() => void check()}>Check again</button>
              {!!library?.stored && online && <button onClick={() => setConfirm(true)}>Remove downloads</button>}
            </>}
          </>}
      </div>
      {controlled && library && <details>
        <summary className="text-sm font-semibold">Available offline ({ready.length} tools)</summary>
        <div className={styles.ready}>
          {library.shared && <StudioLink href="/workflows/">Workflows</StudioLink>}
          {ready.map((tool) => <StudioLink key={tool.slug} href={`/tools/${tool.slug}/`}>{tool.name}</StudioLink>)}
          {!library.shared && <p>The shared app download is incomplete.</p>}
        </div>
      </details>}
    </section>
  );
}
