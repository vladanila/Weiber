"use client";

import { WorkspaceSplit } from "@/components/WorkspaceSplit";

import { Calculator, Delete, Equal } from "lucide-react";
import { useState } from "react";
import type { ToolComponentProps } from "@/tools/types";

function evaluateExpression(raw: string): string {
  const sanitized = raw
    .replace(/π/g, "Math.PI")
    .replace(/\be\b/g, "Math.E")
    .replace(/\bsin\(/g, "Math.sin(")
    .replace(/\bcos\(/g, "Math.cos(")
    .replace(/\btan\(/g, "Math.tan(")
    .replace(/\bsqrt\(/g, "Math.sqrt(")
    .replace(/\blog\(/g, "Math.log10(")
    .replace(/\bln\(/g, "Math.log(")
    .replace(/\^/g, "**");

  if (!/^[0-9+\-*/().,%\sMathPIEsincoqtlg]+$/.test(sanitized)) {
    return "Invalid syntax";
  }
  try {
    const fn = new Function(`"use strict"; return (${sanitized});`);
    const res = fn();
    if (typeof res !== "number" || !Number.isFinite(res)) return "Error";
    return String(Number(res.toPrecision(12)));
  } catch {
    return "Error";
  }
}

export default function ScientificCalc({ notify }: ToolComponentProps) {
  const [expr, setExpr] = useState("sqrt(144) + sin(0) + 2^8");
  const [history, setHistory] = useState<Array<{ expr: string; res: string }>>([]);

  const handleEval = () => {
    const res = evaluateExpression(expr);
    if (res === "Error" || res === "Invalid syntax") {
      notify(res, "warn");
      return;
    }
    setHistory((prev) => [{ expr, res }, ...prev].slice(0, 8));
    setExpr(res);
  };

  const append = (tok: string) => setExpr((prev) => prev + tok);

  const buttons = [
    "sin(", "cos(", "tan(", "sqrt(",
    "log(", "ln(", "(", ")",
    "7", "8", "9", "/",
    "4", "5", "6", "*",
    "1", "2", "3", "-",
    "0", ".", "^", "+",
    "π", "e", "%",
  ];

  return (
    <WorkspaceSplit initial={280} className="studio-card gap-6 rounded-3xl p-5 sm:p-6">
      <div className="space-y-4">
        <div className="flex items-center gap-2">
          <input
            type="text"
            value={expr}
            onChange={(e) => setExpr(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") handleEval();
            }}
            className="w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 py-3 font-[family-name:var(--font-mono)] text-base font-bold text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
          />
          <button
            type="button"
            onClick={() => setExpr("")}
            aria-label="Clear expression"
            className="flex size-11 shrink-0 items-center justify-center rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--rose)]"
          >
            <Delete className="size-4" />
          </button>
          <button
            type="button"
            onClick={handleEval}
            aria-label="Evaluate"
            className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-[var(--accent)] text-[var(--accent-contrast)]"
          >
            <Equal className="size-4" />
          </button>
        </div>

        <div className="grid grid-cols-4 gap-2">
          {buttons.map((b) => (
            <button
              key={b}
              type="button"
              onClick={() => append(b)}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] py-2.5 font-[family-name:var(--font-mono)] text-xs font-semibold text-[var(--text-primary)] transition hover:border-[var(--accent)]"
            >
              {b}
            </button>
          ))}
          <button
            type="button"
            onClick={handleEval}
            className="rounded-xl bg-[var(--accent)] py-2.5 font-[family-name:var(--font-mono)] text-xs font-bold text-[var(--accent-contrast)]"
          >
            =
          </button>
        </div>
      </div>

      <aside className="space-y-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 p-4 text-xs">
        <p className="flex items-center gap-1.5 font-semibold text-[var(--text-primary)]">
          <Calculator className="size-3.5 text-[var(--accent)]" />
          History
        </p>
        {history.length === 0 ? (
          <p className="text-[var(--text-muted)]">Press Enter or = to log calculations.</p>
        ) : (
          <div className="space-y-1.5">
            {history.map((h, i) => (
              <button
                key={`${h.expr}-${i}`}
                type="button"
                onClick={() => setExpr(h.res)}
                className="block w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-left hover:border-[var(--accent)]"
              >
                <p className="truncate font-[family-name:var(--font-mono)] text-[11px] text-[var(--text-muted)]">
                  {h.expr}
                </p>
                <p className="font-[family-name:var(--font-mono)] font-bold text-[var(--text-primary)]">
                  = {h.res}
                </p>
              </button>
            ))}
          </div>
        )}
      </aside>
    </WorkspaceSplit>
  );
}
