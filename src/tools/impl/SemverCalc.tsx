"use client";

import { GitCompareArrows } from "lucide-react";
import { useMemo, useState } from "react";

function parseSemver(v: string) {
  const m = v.trim().replace(/^v/, "").match(/^(\d+)\.(\d+)\.(\d+)(?:-([a-zA-Z0-9.-]+))?$/);
  if (!m) return null;
  return {
    major: Number(m[1]),
    minor: Number(m[2]),
    patch: Number(m[3]),
    pre: m[4] ?? "",
  };
}

export default function SemverCalc() {
  const [verA, setVerA] = useState("1.4.2");
  const [verB, setVerB] = useState("1.5.0");

  const parsedA = useMemo(() => parseSemver(verA), [verA]);
  const parsedB = useMemo(() => parseSemver(verB), [verB]);

  const comparison = useMemo(() => {
    if (!parsedA || !parsedB) return "Enter valid SemVer strings (e.g. 1.4.2)";
    if (parsedA.major !== parsedB.major) return parsedA.major > parsedB.major ? "A > B" : "A < B";
    if (parsedA.minor !== parsedB.minor) return parsedA.minor > parsedB.minor ? "A > B" : "A < B";
    if (parsedA.patch !== parsedB.patch) return parsedA.patch > parsedB.patch ? "A > B" : "A < B";
    return "A == B";
  }, [parsedA, parsedB]);

  return (
    <div className="studio-card space-y-5 rounded-3xl p-5 sm:p-6">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5 text-xs">
          <label className="font-semibold text-[var(--text-primary)]">Version A</label>
          <input
            type="text"
            value={verA}
            onChange={(e) => setVerA(e.target.value)}
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 font-[family-name:var(--font-mono)] text-sm font-bold"
          />
        </div>
        <div className="space-y-1.5 text-xs">
          <label className="font-semibold text-[var(--text-primary)]">Version B</label>
          <input
            type="text"
            value={verB}
            onChange={(e) => setVerB(e.target.value)}
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 font-[family-name:var(--font-mono)] text-sm font-bold"
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--accent-soft)] px-4 py-3 text-sm font-bold text-[var(--text-primary)]">
        <span className="inline-flex items-center gap-2">
          <GitCompareArrows className="size-4 text-[var(--accent)]" />
          Result: {comparison}
        </span>
        {parsedA && (
          <div className="flex flex-wrap gap-1.5 text-xs">
            {[
              { label: "Patch", val: `${parsedA.major}.${parsedA.minor}.${parsedA.patch + 1}` },
              { label: "Minor", val: `${parsedA.major}.${parsedA.minor + 1}.0` },
              { label: "Major", val: `${parsedA.major + 1}.0.0` },
            ].map((b) => (
              <button
                key={b.label}
                type="button"
                onClick={() => setVerA(b.val)}
                className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 font-[family-name:var(--font-mono)] text-[11px] hover:border-[var(--accent)]"
              >
                {b.label} → {b.val}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
