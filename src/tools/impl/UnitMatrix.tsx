"use client";

import { Copy } from "lucide-react";
import { useMemo, useState } from "react";
import { copyToClipboard } from "@/lib/browser";
import {
  UNIT_DIMENSIONS,
  formatConvertedNumber,
  type UnitContext,
  type UnitDimensionId,
} from "@/lib/unitEngine";
import type { ToolComponentProps } from "@/tools/types";

export default function UnitMatrix({
  stagedInput,
  notify,
}: ToolComponentProps) {
  const initialParsed = useMemo(() => {
    if (stagedInput?.mode === "text" && stagedInput.text) {
      const m = stagedInput.text.trim().match(/^(-?\d+(?:\.\d+)?)\s*([a-zA-Z°]+)?$/);
      if (m) {
        return { numStr: m[1], unitHint: m[2]?.toLowerCase() ?? "" };
      }
    }
    return null;
  }, [stagedInput]);

  const [dimensionId, setDimensionId] = useState<UnitDimensionId>(() => {
    if (initialParsed?.unitHint) {
      for (const dim of UNIT_DIMENSIONS) {
        if (dim.units.some((u) => u.id.toLowerCase() === initialParsed.unitHint)) {
          return dim.id;
        }
      }
    }
    return "length";
  });

  const dimension = useMemo(
    () =>
      UNIT_DIMENSIONS.find((d) => d.id === dimensionId) ?? UNIT_DIMENSIONS[0],
    [dimensionId]
  );

  const [sourceUnitId, setSourceUnitId] = useState<string>(() => {
    if (initialParsed?.unitHint) {
      const match = dimension.units.find(
        (u) => u.id.toLowerCase() === initialParsed.unitHint
      );
      if (match) return match.id;
    }
    return dimension.defaultUnitId;
  });

  const [rawValue, setRawValue] = useState<string>(
    () => initialParsed?.numStr ?? dimension.defaultValue
  );
  const [precision, setPrecision] = useState<"auto" | 2 | 4 | 6>("auto");
  const [rootFontPx, setRootFontPx] = useState(16);
  const [viewportWidthPx, setViewportWidthPx] = useState(1440);
  const [viewportHeightPx, setViewportHeightPx] = useState(900);

  const handleSelectDimension = (nextId: UnitDimensionId) => {
    const nextDim =
      UNIT_DIMENSIONS.find((d) => d.id === nextId) ?? UNIT_DIMENSIONS[0];
    setDimensionId(nextId);
    setSourceUnitId(nextDim.defaultUnitId);
    setRawValue(nextDim.defaultValue);
  };

  const results = useMemo(() => {
    const numeric = Number(rawValue);
    const ctx: UnitContext = {
      rootFontPx: Math.max(1, rootFontPx),
      viewportWidthPx: Math.max(1, viewportWidthPx),
      viewportHeightPx: Math.max(1, viewportHeightPx),
    };
    const sourceUnit =
      dimension.units.find((u) => u.id === sourceUnitId) ?? dimension.units[0];

    if (rawValue.trim() === "" || !Number.isFinite(numeric)) {
      return dimension.units.map((u) => ({
        unit: u,
        formatted: "—",
      }));
    }

    const base = sourceUnit.toBase(numeric, ctx);
    return dimension.units.map((u) => ({
      unit: u,
      formatted: formatConvertedNumber(u.fromBase(base, ctx), precision),
    }));
  }, [
    dimension,
    precision,
    rawValue,
    rootFontPx,
    sourceUnitId,
    viewportHeightPx,
    viewportWidthPx,
  ]);

  const handleCopyCell = async (formatted: string, symbol: string) => {
    if (formatted === "—") return;
    const text = `${formatted} ${symbol}`;
    const ok = await copyToClipboard(text);
    notify(ok ? `Copied ${text}` : "Copy failed", ok ? "success" : "warn");
  };

  return (
    <div className="studio-card overflow-hidden rounded-3xl">
      {/* Dimension Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 px-4 py-3 sm:px-6">
        <div
          role="tablist"
          aria-label="Unit dimensions"
          className="no-scrollbar flex items-center gap-1 overflow-x-auto rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1"
        >
          {UNIT_DIMENSIONS.map((dim) => (
            <button
              key={dim.id}
              type="button"
              role="tab"
              aria-selected={dimensionId === dim.id}
              onClick={() => handleSelectDimension(dim.id)}
              className={`shrink-0 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                dimensionId === dim.id
                  ? "bg-[var(--accent)] text-[var(--accent-contrast)]"
                  : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              }`}
            >
              {dim.name}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1 text-xs">
          {(["auto", 2, 4, 6] as const).map((p) => (
            <button
              key={String(p)}
              type="button"
              onClick={() => setPrecision(p)}
              className={`rounded-lg px-2.5 py-1 font-[family-name:var(--font-mono)] font-medium transition ${
                precision === p
                  ? "bg-[var(--bg-elevated)] text-[var(--text-primary)]"
                  : "text-[var(--text-muted)]"
              }`}
            >
              {p === "auto" ? "Auto" : `${p}dp`}
            </button>
          ))}
        </div>
      </div>

      {/* Input Stage */}
      <div className="border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]/30 p-5 sm:p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <label className="flex-1 space-y-1.5 text-xs">
            <span className="font-semibold text-[var(--text-secondary)]">
              Input Value
            </span>
            <input
              type="number"
              step="any"
              aria-label="Unit input value"
              value={rawValue}
              onChange={(e) => setRawValue(e.target.value)}
              className="w-full rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 py-3 font-[family-name:var(--font-mono)] text-xl font-bold text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
            />
          </label>

          <label className="space-y-1.5 text-xs sm:w-56">
            <span className="font-semibold text-[var(--text-secondary)]">
              Source Unit
            </span>
            <select
              aria-label="Source unit"
              value={sourceUnitId}
              onChange={(e) => setSourceUnitId(e.target.value)}
              className="w-full rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 py-3.5 font-[family-name:var(--font-mono)] text-sm font-semibold text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
            >
              {dimension.units.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.label} ({u.symbol})
                </option>
              ))}
            </select>
          </label>
        </div>

        {dimensionId === "css" && (
          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            <label className="flex items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs">
              <span className="text-[var(--text-muted)]">Root font (px)</span>
              <input
                type="number"
                min={1}
                value={rootFontPx}
                onChange={(e) => setRootFontPx(Number(e.target.value) || 16)}
                className="w-20 bg-transparent text-right font-[family-name:var(--font-mono)] font-bold text-[var(--text-primary)] focus:outline-none"
              />
            </label>
            <label className="flex items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs">
              <span className="text-[var(--text-muted)]">Viewport W (px)</span>
              <input
                type="number"
                min={1}
                value={viewportWidthPx}
                onChange={(e) =>
                  setViewportWidthPx(Number(e.target.value) || 1440)
                }
                className="w-20 bg-transparent text-right font-[family-name:var(--font-mono)] font-bold text-[var(--text-primary)] focus:outline-none"
              />
            </label>
            <label className="flex items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs">
              <span className="text-[var(--text-muted)]">Viewport H (px)</span>
              <input
                type="number"
                min={1}
                value={viewportHeightPx}
                onChange={(e) =>
                  setViewportHeightPx(Number(e.target.value) || 900)
                }
                className="w-20 bg-transparent text-right font-[family-name:var(--font-mono)] font-bold text-[var(--text-primary)] focus:outline-none"
              />
            </label>
          </div>
        )}
      </div>

      {/* Simultaneous Matrix Grid */}
      <div className="grid gap-3 p-5 sm:grid-cols-2 sm:p-6 lg:grid-cols-3">
        {results.map(({ unit, formatted }) => {
          const isSource = unit.id === sourceUnitId;
          return (
            <div
              key={unit.id}
              className={`rounded-2xl border p-4 transition ${
                isSource
                  ? "border-[var(--accent)] bg-[var(--accent-soft)]"
                  : "border-[var(--border-subtle)] bg-[var(--bg-elevated)]/50 hover:border-[var(--border-strong)]"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setSourceUnitId(unit.id);
                    if (formatted !== "—") setRawValue(formatted);
                  }}
                  title="Use this unit as input"
                  className="text-left text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--accent)]"
                >
                  {unit.label}
                </button>
                <button
                  type="button"
                  onClick={() => void handleCopyCell(formatted, unit.symbol)}
                  aria-label={`Copy ${unit.label} value`}
                  className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1.5 text-[var(--text-muted)] hover:border-[var(--accent)] hover:text-[var(--text-primary)]"
                >
                  <Copy className="size-3" />
                </button>
              </div>
              <p className="mt-2 truncate font-[family-name:var(--font-mono)] text-lg font-bold text-[var(--text-primary)]">
                {formatted}{" "}
                <span className="text-xs font-medium text-[var(--text-muted)]">
                  {unit.symbol}
                </span>
              </p>
            </div>
          );
        })}
      </div>

      {/* Status Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] bg-[var(--bg-elevated)]/70 px-6 py-2.5 text-xs text-[var(--text-muted)]">
        <span className="font-medium text-[var(--accent)]">
          {dimension.name} · {dimension.units.length} simultaneous units
        </span>
        <span>Zero-latency local math · 0 bytes uploaded</span>
      </div>
    </div>
  );
}
