"use client";

import { WorkspaceSplit } from "@/components/WorkspaceSplit";

import { Copy, Download, Plus, Shuffle, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import { copyToClipboard, downloadBlob } from "@/lib/browser";
import {
  GRADIENT_PRESETS,
  buildGradientCssRule,
  buildGradientExpression,
  randomGradientConfig,
  renderGradientToPngBlob,
  type GradientConfig,
  type GradientType,
} from "@/lib/gradientTools";
import type { ToolComponentProps } from "@/tools/types";

function makeStops(
  rawStops: Array<{ color: string; position: number }>
): GradientConfig["stops"] {
  return rawStops.map((s, idx) => ({
    id: `stop-${idx}-${s.position}`,
    color: s.color,
    position: s.position,
  }));
}

function isHexColor(value: string): boolean {
  return /^#[0-9a-fA-F]{6}$/.test(value.trim());
}

export default function GradientLab({
  stagedInput,
  notify,
}: ToolComponentProps) {
  const [config, setConfig] = useState<GradientConfig>(() => {
    const base = GRADIENT_PRESETS[0].config;
    const handoffHex =
      stagedInput?.mode === "text" &&
      stagedInput.text &&
      isHexColor(stagedInput.text)
        ? stagedInput.text.trim()
        : null;
    const stops = makeStops(base.stops);
    if (handoffHex && stops[0]) {
      stops[0] = { ...stops[0], color: handoffHex };
    }
    return { ...base, stops };
  });

  const [exportWidth, setExportWidth] = useState(1920);
  const [exportHeight, setExportHeight] = useState(1080);
  const [exporting, setExporting] = useState(false);

  const gradientExpr = useMemo(
    () => buildGradientExpression(config),
    [config]
  );
  const cssRule = useMemo(() => buildGradientCssRule(config), [config]);

  const handleCopyCss = async () => {
    const ok = await copyToClipboard(cssRule);
    notify(ok ? "Copied CSS gradient rule" : "Copy failed", ok ? "success" : "warn");
  };

  const handleExportPng = async () => {
    setExporting(true);
    try {
      const blob = await renderGradientToPngBlob(
        config,
        exportWidth,
        exportHeight
      );
      downloadBlob(blob, `weiber-gradient-${exportWidth}x${exportHeight}.png`);
      notify(`Exported ${exportWidth}×${exportHeight} PNG`, "success");
    } catch (err) {
      notify(
        err instanceof Error ? err.message : "Failed to export PNG",
        "warn"
      );
    } finally {
      setExporting(false);
    }
  };

  const updateStop = (
    id: string,
    patch: Partial<{ color: string; position: number }>
  ) => {
    setConfig((prev) => ({
      ...prev,
      stops: prev.stops.map((s) => (s.id === id ? { ...s, ...patch } : s)),
    }));
  };

  const addStop = () => {
    if (config.stops.length >= 8) {
      notify("Maximum 8 stops reached", "warn");
      return;
    }
    setConfig((prev) => ({
      ...prev,
      stops: [
        ...prev.stops,
        {
          id: `stop-${Date.now()}`,
          color: "#f472b6",
          position: 75,
        },
      ],
    }));
  };

  const removeStop = (id: string) => {
    if (config.stops.length <= 2) {
      notify("At least 2 color stops are required", "warn");
      return;
    }
    setConfig((prev) => ({
      ...prev,
      stops: prev.stops.filter((s) => s.id !== id),
    }));
  };

  return (
    <div className="studio-card overflow-hidden rounded-3xl">
      {/* Top Toolbar */}
      <div data-workspace-bar className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 px-4 py-3 sm:px-6">
        <div
          role="radiogroup"
          aria-label="Gradient Type"
          className="flex items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1"
        >
          {(["linear", "radial", "conic"] as GradientType[]).map((mode) => (
            <button
              key={mode}
              type="button"
              role="radio"
              aria-checked={config.type === mode}
              onClick={() => setConfig((prev) => ({ ...prev, type: mode }))}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold capitalize transition ${
                config.type === mode
                  ? "bg-[var(--accent)] text-[var(--accent-contrast)]"
                  : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              }`}
            >
              {mode}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setConfig(randomGradientConfig(config.type));
              notify("Generated random gradient", "info");
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
          >
            <Shuffle className="size-3.5 text-[var(--amber)]" />
            <span>Randomize</span>
          </button>

          <button
            type="button"
            onClick={handleCopyCss}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent)]"
          >
            <Copy className="size-3.5 text-[var(--accent)]" />
            <span>Copy CSS</span>
          </button>

          <button
            type="button"
            disabled={exporting}
            onClick={() => void handleExportPng()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-3.5 py-1.5 text-xs font-semibold text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)] disabled:opacity-60"
          >
            <Download className="size-3.5" />
            <span>{exporting ? "Rendering…" : "Export PNG"}</span>
          </button>
        </div>
      </div>

      {/* Main Preview + Controls */}
      <WorkspaceSplit initial={340}>
        {/* Left: Live Preview & CSS Code */}
        <div className="flex flex-col justify-between gap-4 border-b border-[var(--border-subtle)] p-4 sm:p-6 lg:border-b-0 lg:border-r">
          <div
            aria-label="Live gradient canvas preview"
            className="min-h-[340px] w-full flex-1 rounded-2xl border border-[var(--border-subtle)] shadow-inner"
            style={{ background: gradientExpr }}
          />

          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 p-4">
            <div className="mb-1.5 flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              <span>Generated CSS</span>
              <span>Ready to paste</span>
            </div>
            <code className="block break-all font-[family-name:var(--font-mono)] text-xs leading-relaxed text-[var(--text-primary)]">
              {cssRule}
            </code>
          </div>
        </div>

        {/* Right: Geometry, Stops, Presets, Export Size */}
        <aside className="space-y-6 bg-[var(--bg-elevated)]/40 p-5">
          {/* Angle & Origin */}
          <div className="space-y-3">
            <h2 className="font-[family-name:var(--font-mono)] text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              Geometry
            </h2>

            {config.type !== "radial" && (
              <label className="block space-y-1.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-[var(--text-secondary)]">Angle</span>
                  <span className="font-[family-name:var(--font-mono)] font-bold text-[var(--text-primary)]">
                    {config.angle}°
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={360}
                  value={config.angle}
                  onChange={(e) =>
                    setConfig((prev) => ({
                      ...prev,
                      angle: Number(e.target.value),
                    }))
                  }
                  className="w-full accent-[var(--accent)]"
                />
              </label>
            )}

            {config.type !== "linear" && (
              <>
                <label className="block space-y-1.5 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-[var(--text-secondary)]">Center X</span>
                    <span className="font-[family-name:var(--font-mono)] font-bold text-[var(--text-primary)]">
                      {config.centerX}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={config.centerX}
                    onChange={(e) =>
                      setConfig((prev) => ({
                        ...prev,
                        centerX: Number(e.target.value),
                      }))
                    }
                    className="w-full accent-[var(--accent)]"
                  />
                </label>

                <label className="block space-y-1.5 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-[var(--text-secondary)]">Center Y</span>
                    <span className="font-[family-name:var(--font-mono)] font-bold text-[var(--text-primary)]">
                      {config.centerY}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={config.centerY}
                    onChange={(e) =>
                      setConfig((prev) => ({
                        ...prev,
                        centerY: Number(e.target.value),
                      }))
                    }
                    className="w-full accent-[var(--accent)]"
                  />
                </label>
              </>
            )}
          </div>

          {/* Stops */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-[family-name:var(--font-mono)] text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                Color Stops ({config.stops.length})
              </h2>
              <button
                type="button"
                onClick={addStop}
                aria-label="Add color stop"
                className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1 text-[11px] font-medium text-[var(--text-primary)] hover:border-[var(--accent)]"
              >
                <Plus className="size-3" />
                Add
              </button>
            </div>

            <div className="space-y-2">
              {config.stops.map((stop, idx) => (
                <div
                  key={stop.id}
                  className="flex items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-2"
                >
                  <input
                    type="color"
                    aria-label={`Color stop ${idx + 1}`}
                    value={isHexColor(stop.color) ? stop.color : "#2dd4bf"}
                    onChange={(e) =>
                      updateStop(stop.id, { color: e.target.value })
                    }
                    className="size-8 shrink-0 cursor-pointer rounded-md border border-[var(--border-subtle)] bg-transparent p-0"
                  />
                  <input
                    type="text"
                    aria-label={`Hex value for stop ${idx + 1}`}
                    value={stop.color}
                    onChange={(e) =>
                      updateStop(stop.id, { color: e.target.value })
                    }
                    className="w-24 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 py-1 font-[family-name:var(--font-mono)] text-xs text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
                  />
                  <div className="flex flex-1 items-center gap-1">
                    <input
                      type="number"
                      aria-label={`Position percentage for stop ${idx + 1}`}
                      min={0}
                      max={100}
                      value={stop.position}
                      onChange={(e) =>
                        updateStop(stop.id, {
                          position: Math.max(
                            0,
                            Math.min(100, Number(e.target.value) || 0)
                          ),
                        })
                      }
                      className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 py-1 font-[family-name:var(--font-mono)] text-xs text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
                    />
                    <span className="text-xs text-[var(--text-muted)]">%</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeStop(stop.id)}
                    aria-label={`Remove stop ${idx + 1}`}
                    className="rounded-lg p-1 text-[var(--text-muted)] hover:text-[var(--rose)]"
                  >
                    <Trash2 className="size-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Presets */}
          <div className="space-y-2.5">
            <h2 className="font-[family-name:var(--font-mono)] text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              Presets
            </h2>
            <div className="grid grid-cols-3 gap-2">
              {GRADIENT_PRESETS.map((preset) => {
                const bg = buildGradientExpression({
                  ...preset.config,
                  stops: makeStops(preset.config.stops),
                });
                return (
                  <button
                    key={preset.name}
                    type="button"
                    onClick={() =>
                      setConfig({
                        ...preset.config,
                        stops: makeStops(preset.config.stops),
                      })
                    }
                    className="group overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-left transition hover:border-[var(--accent)]"
                  >
                    <div className="h-7 w-full" style={{ background: bg }} />
                    <span className="block truncate px-2 py-1 text-[11px] font-semibold text-[var(--text-primary)]">
                      {preset.name}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* PNG Dimensions */}
          <div className="space-y-2.5">
            <h2 className="font-[family-name:var(--font-mono)] text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              PNG Export Size
            </h2>
            <div className="grid grid-cols-2 gap-2">
              <label className="flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs">
                <span className="text-[var(--text-muted)]">W</span>
                <input
                  type="number"
                  min={16}
                  max={4096}
                  value={exportWidth}
                  onChange={(e) =>
                    setExportWidth(Number(e.target.value) || 1920)
                  }
                  className="w-full bg-transparent font-[family-name:var(--font-mono)] text-[var(--text-primary)] focus:outline-none"
                />
              </label>
              <label className="flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs">
                <span className="text-[var(--text-muted)]">H</span>
                <input
                  type="number"
                  min={16}
                  max={4096}
                  value={exportHeight}
                  onChange={(e) =>
                    setExportHeight(Number(e.target.value) || 1080)
                  }
                  className="w-full bg-transparent font-[family-name:var(--font-mono)] text-[var(--text-primary)] focus:outline-none"
                />
              </label>
            </div>
          </div>
        </aside>
      </WorkspaceSplit>

      {/* Status Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] bg-[var(--bg-elevated)]/70 px-6 py-2.5 text-xs text-[var(--text-muted)]">
        <span className="truncate font-[family-name:var(--font-mono)] text-[var(--accent)]">
          {gradientExpr}
        </span>
        <span>Rendered locally via Canvas 2D · 0 bytes uploaded</span>
      </div>
    </div>
  );
}
