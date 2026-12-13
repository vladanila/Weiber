"use client";

import { Copy } from "lucide-react";
import { useMemo, useState } from "react";
import { copyToClipboard } from "@/lib/browser";
import {
  convertIntegerBase,
  formatDurationCompact,
} from "@/lib/utilityTools";
import type { ToolComponentProps } from "@/tools/types";

export default function NumberBaseCalc({ notify }: ToolComponentProps) {
  const [base, setBase] = useState<2 | 8 | 10 | 16>(10);
  const [rawValue, setRawValue] = useState("255");

  const [sizeMb, setSizeMb] = useState(1250);
  const [speedMbps, setSpeedMbps] = useState(100);

  const converted = useMemo(
    () => convertIntegerBase(rawValue, base),
    [rawValue, base]
  );

  const transferSecs = useMemo(() => {
    if (sizeMb <= 0 || speedMbps <= 0) return 0;
    return (sizeMb * 8) / speedMbps;
  }, [sizeMb, speedMbps]);

  return (
    <div className="grid gap-5 lg:grid-cols-2">
      {/* Base Converter */}
      <div className="studio-card space-y-4 rounded-3xl p-6">
        <h2 className="font-[family-name:var(--font-display)] text-lg font-bold text-[var(--text-primary)]">
          Number Base Converter
        </h2>

        <div className="grid grid-cols-4 gap-1.5 text-xs">
          {(
            [
              { b: 10, label: "DEC (10)" },
              { b: 16, label: "HEX (16)" },
              { b: 2, label: "BIN (2)" },
              { b: 8, label: "OCT (8)" },
            ] as const
          ).map((item) => (
            <button
              key={item.b}
              type="button"
              onClick={() => setBase(item.b)}
              className={`rounded-xl border py-2 font-[family-name:var(--font-mono)] font-bold ${
                base === item.b
                  ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
                  : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <input
          type="text"
          value={rawValue}
          onChange={(e) => setRawValue(e.target.value)}
          placeholder="Enter integer value…"
          className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2.5 font-[family-name:var(--font-mono)] text-sm font-bold text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
        />

        <div className="space-y-2 text-xs">
          {[
            { label: "Decimal", val: converted.dec },
            { label: "Hexadecimal", val: `0x${converted.hex}` },
            { label: "Binary", val: converted.bin },
            { label: "Octal", val: `0o${converted.oct}` },
          ].map((row) => (
            <div
              key={row.label}
              className="flex items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 px-3.5 py-2.5"
            >
              <span className="text-[var(--text-muted)]">{row.label}</span>
              <button
                type="button"
                onClick={() => {
                  void copyToClipboard(row.val).then((ok) =>
                    notify(ok ? `Copied ${row.val}` : "Clipboard unavailable", ok ? "success" : "warn")
                  );
                }}
                className="inline-flex items-center gap-1.5 font-[family-name:var(--font-mono)] font-bold text-[var(--text-primary)]"
              >
                <span className="truncate max-w-[200px]">{row.val}</span>
                <Copy className="size-3 text-[var(--text-muted)]" />
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Transfer Time / Bandwidth ETA */}
      <div className="studio-card space-y-4 rounded-3xl p-6">
        <h2 className="font-[family-name:var(--font-display)] text-lg font-bold text-[var(--text-primary)]">
          Bandwidth &amp; Transfer Time ETA
        </h2>

        <div className="grid grid-cols-2 gap-3 text-xs">
          <div className="space-y-1">
            <label htmlFor="dl-mb" className="block font-semibold text-[var(--text-muted)]">
              File Size (MB)
            </label>
            <input
              id="dl-mb"
              type="number"
              min={1}
              value={sizeMb}
              onChange={(e) => setSizeMb(Math.max(0, Number(e.target.value)))}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 font-[family-name:var(--font-mono)] font-bold text-[var(--text-primary)]"
            />
          </div>
          <div className="space-y-1">
            <label htmlFor="dl-mbps" className="block font-semibold text-[var(--text-muted)]">
              Speed (Mbps)
            </label>
            <input
              id="dl-mbps"
              type="number"
              min={1}
              value={speedMbps}
              onChange={(e) => setSpeedMbps(Math.max(1, Number(e.target.value)))}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 font-[family-name:var(--font-mono)] font-bold text-[var(--text-primary)]"
            />
          </div>
        </div>

        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 p-5 text-center">
          <p className="text-xs text-[var(--text-muted)]">Estimated Transfer Duration</p>
          <p className="mt-1 font-[family-name:var(--font-mono)] text-3xl font-bold text-[var(--accent)]">
            {formatDurationCompact(transferSecs)}
          </p>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            Throughput: {(speedMbps / 8).toFixed(2)} MB/s
          </p>
        </div>
      </div>
    </div>
  );
}
