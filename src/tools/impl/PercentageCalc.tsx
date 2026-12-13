"use client";

import { useState } from "react";
import { reduceAspectRatio } from "@/lib/utilityTools";
import type { ToolComponentProps } from "@/tools/types";

export default function PercentageCalc(_props: ToolComponentProps) {
  void _props;
  const [pctOfX, setPctOfX] = useState(15);
  const [pctOfY, setPctOfY] = useState(240);

  const [partA, setPartA] = useState(32);
  const [wholeB, setWholeB] = useState(128);

  const [fromVal, setFromVal] = useState(80);
  const [toVal, setToVal] = useState(110);

  const [ratioW, setRatioW] = useState(1920);
  const [ratioH, setRatioH] = useState(1080);
  const [scaleTargetW, setScaleTargetW] = useState(1280);

  const pctValue = ((pctOfX / 100) * pctOfY).toFixed(2).replace(/\.00$/, "");
  const isPct = wholeB !== 0 ? ((partA / wholeB) * 100).toFixed(2).replace(/\.00$/, "") : "0";
  const pctDelta =
    fromVal !== 0 ? (((toVal - fromVal) / Math.abs(fromVal)) * 100).toFixed(2).replace(/\.00$/, "") : "0";
  const scaledHeight = ratioW > 0 ? Math.round((scaleTargetW / ratioW) * ratioH) : 0;

  return (
    <div className="grid gap-5 md:grid-cols-2">
      {/* 1. X% of Y */}
      <div className="studio-card space-y-4 rounded-3xl p-6">
        <p className="font-[family-name:var(--font-mono)] text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
          Percentage of Value
        </p>
        <div className="flex flex-wrap items-center gap-2 text-sm font-medium">
          <span>What is</span>
          <input
            type="number"
            value={pctOfX}
            onChange={(e) => setPctOfX(Number(e.target.value))}
            className="w-24 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 font-[family-name:var(--font-mono)] font-bold text-[var(--text-primary)]"
          />
          <span>% of</span>
          <input
            type="number"
            value={pctOfY}
            onChange={(e) => setPctOfY(Number(e.target.value))}
            className="w-28 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 font-[family-name:var(--font-mono)] font-bold text-[var(--text-primary)]"
          />
          <span>?</span>
        </div>
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 px-4 py-3">
          <span className="text-xs text-[var(--text-muted)]">Result: </span>
          <span className="font-[family-name:var(--font-mono)] text-xl font-bold text-[var(--accent)]">
            {pctValue}
          </span>
        </div>
      </div>

      {/* 2. A is what % of B */}
      <div className="studio-card space-y-4 rounded-3xl p-6">
        <p className="font-[family-name:var(--font-mono)] text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
          Share Percentage
        </p>
        <div className="flex flex-wrap items-center gap-2 text-sm font-medium">
          <input
            type="number"
            value={partA}
            onChange={(e) => setPartA(Number(e.target.value))}
            className="w-24 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 font-[family-name:var(--font-mono)] font-bold text-[var(--text-primary)]"
          />
          <span>is what % of</span>
          <input
            type="number"
            value={wholeB}
            onChange={(e) => setWholeB(Number(e.target.value))}
            className="w-28 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 font-[family-name:var(--font-mono)] font-bold text-[var(--text-primary)]"
          />
          <span>?</span>
        </div>
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 px-4 py-3">
          <span className="text-xs text-[var(--text-muted)]">Share: </span>
          <span className="font-[family-name:var(--font-mono)] text-xl font-bold text-[var(--accent)]">
            {isPct}%
          </span>
        </div>
      </div>

      {/* 3. Percentage Change */}
      <div className="studio-card space-y-4 rounded-3xl p-6">
        <p className="font-[family-name:var(--font-mono)] text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
          Percentage Change (Delta)
        </p>
        <div className="flex flex-wrap items-center gap-2 text-sm font-medium">
          <span>From</span>
          <input
            type="number"
            value={fromVal}
            onChange={(e) => setFromVal(Number(e.target.value))}
            className="w-24 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 font-[family-name:var(--font-mono)] font-bold text-[var(--text-primary)]"
          />
          <span>to</span>
          <input
            type="number"
            value={toVal}
            onChange={(e) => setToVal(Number(e.target.value))}
            className="w-24 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 font-[family-name:var(--font-mono)] font-bold text-[var(--text-primary)]"
          />
        </div>
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 px-4 py-3">
          <span className="text-xs text-[var(--text-muted)]">Change: </span>
          <span
            className={`font-[family-name:var(--font-mono)] text-xl font-bold ${
              Number(pctDelta) >= 0 ? "text-[var(--emerald)]" : "text-[var(--rose)]"
            }`}
          >
            {Number(pctDelta) >= 0 ? `+${pctDelta}%` : `${pctDelta}%`}
          </span>
        </div>
      </div>

      {/* 4. Aspect Ratio & Scale */}
      <div className="studio-card space-y-4 rounded-3xl p-6">
        <p className="font-[family-name:var(--font-mono)] text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
          Aspect Ratio ({reduceAspectRatio(ratioW, ratioH)})
        </p>
        <div className="grid grid-cols-3 gap-2 text-xs">
          <div>
            <span className="text-[var(--text-muted)]">Base W</span>
            <input
              type="number"
              value={ratioW}
              onChange={(e) => setRatioW(Math.max(1, Number(e.target.value)))}
              className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 font-[family-name:var(--font-mono)] font-bold text-[var(--text-primary)]"
            />
          </div>
          <div>
            <span className="text-[var(--text-muted)]">Base H</span>
            <input
              type="number"
              value={ratioH}
              onChange={(e) => setRatioH(Math.max(1, Number(e.target.value)))}
              className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 font-[family-name:var(--font-mono)] font-bold text-[var(--text-primary)]"
            />
          </div>
          <div>
            <span className="text-[var(--text-muted)]">Target W</span>
            <input
              type="number"
              value={scaleTargetW}
              onChange={(e) => setScaleTargetW(Math.max(1, Number(e.target.value)))}
              className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 font-[family-name:var(--font-mono)] font-bold text-[var(--accent)]"
            />
          </div>
        </div>
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 px-4 py-3">
          <span className="text-xs text-[var(--text-muted)]">Proportional Output: </span>
          <span className="font-[family-name:var(--font-mono)] text-xl font-bold text-[var(--accent)]">
            {scaleTargetW} × {scaledHeight}
          </span>
        </div>
      </div>
    </div>
  );
}
