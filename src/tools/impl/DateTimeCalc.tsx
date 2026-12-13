"use client";

import { Clock, Copy } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { copyToClipboard } from "@/lib/browser";
import type { ToolComponentProps } from "@/tools/types";

const WORLD_ZONES = [
  { label: "UTC", tz: "UTC" },
  { label: "New York (ET)", tz: "America/New_York" },
  { label: "London (UK)", tz: "Europe/London" },
  { label: "India (IST)", tz: "Asia/Kolkata" },
  { label: "Tokyo (JST)", tz: "Asia/Tokyo" },
] as const;

export default function DateTimeCalc({ notify }: ToolComponentProps) {
  const [epochInput, setEpochInput] = useState("1765281600");
  const [dateA, setDateA] = useState("2026-01-01");
  const [dateB, setDateB] = useState("2026-12-09");
  const [nowMs, setNowMs] = useState<number | null>(null);

  useEffect(() => {
    const sync = () => setNowMs(Date.now());
    const init = window.setTimeout(sync, 0);
    const interval = window.setInterval(sync, 1000);
    return () => {
      window.clearTimeout(init);
      window.clearInterval(interval);
    };
  }, []);

  const parsedEpochDate = useMemo(() => {
    const num = Number(epochInput.trim());
    if (!Number.isFinite(num)) return null;
    const ms = Math.abs(num) > 1e11 ? num : num * 1000;
    const d = new Date(ms);
    return Number.isNaN(d.getTime()) ? null : d;
  }, [epochInput]);

  const dateDiffStats = useMemo(() => {
    const a = new Date(`${dateA}T00:00:00Z`);
    const b = new Date(`${dateB}T00:00:00Z`);
    if (Number.isNaN(a.getTime()) || Number.isNaN(b.getTime())) return null;
    const diffMs = Math.abs(b.getTime() - a.getTime());
    const days = Math.round(diffMs / 86_400_000);
    const weeks = (days / 7).toFixed(1);
    const hours = days * 24;
    return { days, weeks, hours };
  }, [dateA, dateB]);

  return (
    <div className="space-y-6">
      <div className="grid gap-5 lg:grid-cols-2">
        {/* Unix Timestamp Converter */}
        <div className="studio-card space-y-4 rounded-3xl p-6">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-[family-name:var(--font-display)] text-lg font-bold text-[var(--text-primary)]">
              Unix Timestamp Converter
            </h2>
            <button
              type="button"
              onClick={() => setEpochInput(String(Math.floor(Date.now() / 1000)))}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1 text-xs font-semibold text-[var(--accent)] hover:border-[var(--accent)]"
            >
              <Clock className="size-3.5" />
              <span>Set Now</span>
            </button>
          </div>

          <input
            type="text"
            aria-label="Unix timestamp in seconds or milliseconds"
            value={epochInput}
            onChange={(e) => setEpochInput(e.target.value)}
            placeholder="Unix seconds or milliseconds…"
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2.5 font-[family-name:var(--font-mono)] text-sm font-bold text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
          />

          <div className="space-y-2 text-xs">
            <div className="flex items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/50 px-3.5 py-2.5">
              <span className="text-[var(--text-muted)]">ISO 8601 (UTC)</span>
              <button
                type="button"
                onClick={() => {
                  if (!parsedEpochDate) return;
                  void copyToClipboard(parsedEpochDate.toISOString()).then((ok) =>
                    notify(ok ? "Copied ISO timestamp" : "Clipboard unavailable", ok ? "success" : "warn")
                  );
                }}
                className="inline-flex items-center gap-1.5 font-[family-name:var(--font-mono)] font-semibold text-[var(--text-primary)]"
              >
                <span>{parsedEpochDate ? parsedEpochDate.toISOString() : "Invalid"}</span>
                <Copy className="size-3 text-[var(--text-muted)]" />
              </button>
            </div>
            <div className="flex items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/50 px-3.5 py-2.5">
              <span className="text-[var(--text-muted)]">Milliseconds</span>
              <span className="font-[family-name:var(--font-mono)] font-semibold text-[var(--text-primary)]">
                {parsedEpochDate ? parsedEpochDate.getTime() : "—"}
              </span>
            </div>
          </div>
        </div>

        {/* Date Difference */}
        <div className="studio-card space-y-4 rounded-3xl p-6">
          <h2 className="font-[family-name:var(--font-display)] text-lg font-bold text-[var(--text-primary)]">
            Date Duration Calculator
          </h2>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="space-y-1">
              <label htmlFor="dt-a" className="block font-semibold text-[var(--text-muted)]">
                Start Date
              </label>
              <input
                id="dt-a"
                type="date"
                value={dateA}
                onChange={(e) => setDateA(e.target.value)}
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 font-[family-name:var(--font-mono)] font-bold text-[var(--text-primary)]"
              />
            </div>
            <div className="space-y-1">
              <label htmlFor="dt-b" className="block font-semibold text-[var(--text-muted)]">
                End Date
              </label>
              <input
                id="dt-b"
                type="date"
                value={dateB}
                onChange={(e) => setDateB(e.target.value)}
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 font-[family-name:var(--font-mono)] font-bold text-[var(--text-primary)]"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2.5 text-xs">
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 p-3">
              <p className="text-[var(--text-muted)]">Days</p>
              <p className="mt-0.5 font-[family-name:var(--font-mono)] text-lg font-bold text-[var(--accent)]">
                {dateDiffStats ? dateDiffStats.days.toLocaleString() : "—"}
              </p>
            </div>
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 p-3">
              <p className="text-[var(--text-muted)]">Weeks</p>
              <p className="mt-0.5 font-[family-name:var(--font-mono)] text-lg font-bold text-[var(--text-primary)]">
                {dateDiffStats ? dateDiffStats.weeks : "—"}
              </p>
            </div>
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 p-3">
              <p className="text-[var(--text-muted)]">Hours</p>
              <p className="mt-0.5 font-[family-name:var(--font-mono)] text-lg font-bold text-[var(--text-primary)]">
                {dateDiffStats ? dateDiffStats.hours.toLocaleString() : "—"}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* World Timezones */}
      <div className="studio-card space-y-4 rounded-3xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-[family-name:var(--font-display)] text-lg font-bold text-[var(--text-primary)]">
            World Clock Matrix
          </h2>
          <span className="font-[family-name:var(--font-mono)] text-xs text-[var(--text-muted)]">
            Epoch now: {nowMs ? Math.floor(nowMs / 1000) : "—"}
          </span>
        </div>

        <div className="grid gap-3 sm:grid-cols-5">
          {WORLD_ZONES.map((z) => (
            <div
              key={z.tz}
              className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 p-3.5 text-xs"
            >
              <p className="font-semibold text-[var(--text-muted)]">{z.label}</p>
              <p className="mt-1 font-[family-name:var(--font-mono)] text-sm font-bold text-[var(--text-primary)]">
                {nowMs
                  ? new Intl.DateTimeFormat("en-US", {
                      timeZone: z.tz,
                      hour: "2-digit",
                      minute: "2-digit",
                      second: "2-digit",
                      hour12: false,
                    }).format(nowMs)
                  : "--:--:--"}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
