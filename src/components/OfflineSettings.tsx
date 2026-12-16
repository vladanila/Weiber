"use client";

import { useEffect, useState } from "react";
import { getOfflinePlan } from "@/lib/offline";
import { formatBytes } from "@/data/catalog";

export function OfflineSettings({ pins }: { pins: string[] }) {
  const [plan, setPlan] = useState<Awaited<ReturnType<typeof getOfflinePlan>> | null>(null);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("Checking offline storage…");

  useEffect(() => {
    let active = true;
    void getOfflinePlan(pins).then((next) => {
      if (active) {
        setPlan(next);
        setStatus(next.missing.length ? "" : "Pinned tools are saved on this device.");
      }
    }).catch(() => {
      if (active) setStatus("Offline storage is unavailable. Try again when online.");
    });
    return () => { active = false; };
  }, [pins]);

  const save = async () => {
    setBusy(true);
    try {
      const { cache, missing } = await getOfflinePlan(pins);
      for (let i = 0; i < missing.length; i += 8) {
        setStatus(`Saving resources · ${i} of ${missing.length}`);
        await cache.addAll(missing.slice(i, i + 8));
      }
      const next = await getOfflinePlan(pins);
      setPlan(next);
      if (next.missing.length || !navigator.serviceWorker.controller) {
        setStatus("Reload this page to finish setting up offline access.");
      } else {
        setStatus("Pinned tools are saved on this device.");
      }
    } catch {
      setStatus("Could not finish saving. Check your connection and free space, then retry.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="studio-card space-y-3 rounded-3xl p-6">
      <h2 className="text-lg font-bold text-[var(--text-primary)]">Pinned tools offline</h2>
      <p className="text-sm text-[var(--text-secondary)]">
        Save the app resources and {pins.length} pinned tool pages for this version
        {plan ? ` (up to ${formatBytes(plan.bytes)})` : ""}. Your personal files are separate.
        Browsers can evict saved resources when space is low.
      </p>
      <button type="button" disabled={busy || !pins.length} onClick={save}
        className="rounded-xl bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-[var(--accent-contrast)] disabled:opacity-50">
        {busy ? "Saving…" : "Save pinned tools offline"}
      </button>
      <p role="status" className="text-xs text-[var(--text-secondary)]">{status}</p>
    </section>
  );
}
