"use client";

import { Copy, RefreshCw } from "lucide-react";
import { useMemo, useState } from "react";
import { copyToClipboard } from "@/lib/browser";
import type { ToolComponentProps } from "@/tools/types";

const FIRST = ["Ava", "Liam", "Maya", "Noah", "Zoe", "Ethan", "Aria", "Leo"];
const LAST = ["Patel", "Chen", "Sarma", "Kim", "Silva", "Reed", "Park", "Das"];
const ROLES = ["Admin", "Editor", "Viewer", "Analyst"];

export default function MockDataGen({ notify }: ToolComponentProps) {
  const [count, setCount] = useState(5);
  const [format, setFormat] = useState<"json" | "csv" | "sql">("json");
  const [seed, setSeed] = useState(1);

  const output = useMemo(() => {
    const rows = Array.from({ length: count }, (_, i) => {
      const f = FIRST[(i + seed) % FIRST.length];
      const l = LAST[(i * 3 + seed) % LAST.length];
      return {
        id: i + 1,
        name: `${f} ${l}`,
        email: `${f.toLowerCase()}.${l.toLowerCase()}@example.com`,
        role: ROLES[(i + seed) % ROLES.length],
        active: (i + seed) % 3 !== 0,
      };
    });

    if (format === "json") return JSON.stringify(rows, null, 2);
    if (format === "csv") {
      const header = "id,name,email,role,active";
      const body = rows.map((r) => `${r.id},"${r.name}",${r.email},${r.role},${r.active}`);
      return [header, ...body].join("\n");
    }
    return rows
      .map(
        (r) =>
          `INSERT INTO users (id, name, email, role, active) VALUES (${r.id}, '${r.name}', '${r.email}', '${r.role}', ${r.active});`
      )
      .join("\n");
  }, [count, format, seed]);

  return (
    <div className="studio-card space-y-4 rounded-3xl p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <div className="inline-flex rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-0.5">
            {(["json", "csv", "sql"] as const).map((fmt) => (
              <button
                key={fmt}
                type="button"
                onClick={() => setFormat(fmt)}
                className={`rounded-lg px-3 py-1 font-semibold uppercase ${
                  format === fmt ? "bg-[var(--bg-surface)] text-[var(--text-primary)]" : "text-[var(--text-muted)]"
                }`}
              >
                {fmt}
              </button>
            ))}
          </div>
          <label className="flex items-center gap-1.5">
            <span>Rows:</span>
            <input
              type="number"
              min={1}
              max={50}
              value={count}
              onChange={(e) => setCount(Math.min(50, Math.max(1, Number(e.target.value))))}
              className="w-16 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1 font-[family-name:var(--font-mono)]"
            />
          </label>
          <button
            type="button"
            onClick={() => setSeed((s) => s + 1)}
            className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            <RefreshCw className="size-3.5" />
            <span>Regenerate</span>
          </button>
        </div>

        <button
          type="button"
          onClick={async () => {
            const ok = await copyToClipboard(output);
            notify(ok ? `Copied ${format.toUpperCase()} rows` : "Clipboard unavailable", ok ? "success" : "warn");
          }}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 py-1.5 text-xs font-semibold text-[var(--accent-contrast)]"
        >
          <Copy className="size-3.5" />
          <span>Copy Output</span>
        </button>
      </div>

      <textarea
        readOnly
        rows={13}
        value={output}
        className="w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4 font-[family-name:var(--font-mono)] text-xs"
      />
    </div>
  );
}
