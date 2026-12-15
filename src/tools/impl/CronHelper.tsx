"use client";

import { Clock } from "lucide-react";
import { useMemo, useState } from "react";

function describeField(val: string, unit: string): string {
  if (val === "*") return `every ${unit}`;
  if (val.startsWith("*/")) return `every ${val.slice(2)} ${unit}(s)`;
  return `${unit} ${val}`;
}

function matchesField(val: number, expr: string): boolean {
  if (expr === "*") return true;
  for (const part of expr.split(",")) {
    if (part.startsWith("*/")) {
      const step = Number(part.slice(2));
      if (step > 0 && val % step === 0) return true;
    } else if (part.includes("-")) {
      const [a, b] = part.split("-").map(Number);
      if (val >= a && val <= b) return true;
    } else if (Number(part) === val) {
      return true;
    }
  }
  return false;
}

export default function CronHelper() {
  const [expr, setExpr] = useState("*/15 9-17 * * 1-5");

  const parsed = useMemo(() => {
    const parts = expr.trim().split(/\s+/);
    if (parts.length !== 5) {
      return { error: "Enter a standard 5-field cron expression (min hour dom mon dow)", summary: "", runs: [] };
    }
    const [min, hour, dom, mon, dow] = parts;
    const summary = `Runs at ${describeField(min, "minute")}, ${describeField(hour, "hour")}, ${describeField(dom, "day of month")}, ${describeField(mon, "month")}, ${describeField(dow, "weekday")}.`;

    const runs: string[] = [];
    const cursor = new Date();
    cursor.setSeconds(0, 0);
    cursor.setMinutes(cursor.getMinutes() + 1);

    let guard = 0;
    while (runs.length < 5 && guard < 20000) {
      guard++;
      if (
        matchesField(cursor.getMinutes(), min) &&
        matchesField(cursor.getHours(), hour) &&
        matchesField(cursor.getDate(), dom) &&
        matchesField(cursor.getMonth() + 1, mon) &&
        matchesField(cursor.getDay(), dow)
      ) {
        runs.push(cursor.toLocaleString());
      }
      cursor.setMinutes(cursor.getMinutes() + 1);
    }
    return { error: null, summary, runs };
  }, [expr]);

  return (
    <div className="studio-card space-y-5 rounded-3xl p-5 sm:p-6">
      <div className="flex flex-wrap gap-1.5">
        {[
          { label: "Every 15m (Work)", val: "*/15 9-17 * * 1-5" },
          { label: "Daily Midnight", val: "0 0 * * *" },
          { label: "Hourly", val: "0 * * * *" },
          { label: "Weekly Mon 9am", val: "0 9 * * 1" },
        ].map((p) => (
          <button
            key={p.label}
            type="button"
            onClick={() => setExpr(p.val)}
            className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:border-[var(--accent)] hover:text-[var(--text-primary)]"
          >
            {p.label}
          </button>
        ))}
      </div>

      <input
        type="text"
        value={expr}
        onChange={(e) => setExpr(e.target.value)}
        className="w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 py-3 font-[family-name:var(--font-mono)] text-base font-bold text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
      />

      {parsed.error ? (
        <p className="rounded-xl border border-[var(--rose)]/40 bg-[var(--rose)]/10 px-4 py-2.5 text-xs text-[var(--rose)]">
          {parsed.error}
        </p>
      ) : (
        <div className="space-y-4">
          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--accent-soft)] px-4 py-3 text-sm font-medium text-[var(--text-primary)]">
            {parsed.summary}
          </div>
          <div className="space-y-1.5">
            <p className="flex items-center gap-1.5 text-xs font-semibold text-[var(--text-muted)]">
              <Clock className="size-3.5" />
              Next 5 Scheduled Runs (Local Time)
            </p>
            <div className="grid gap-2 sm:grid-cols-5">
              {parsed.runs.map((run) => (
                <div
                  key={run}
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 font-[family-name:var(--font-mono)] text-[11px] text-[var(--text-primary)]"
                >
                  {run}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
