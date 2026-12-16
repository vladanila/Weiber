"use client";

import { DraftBar } from "@/components/DraftRecovery";
import { parseSettings } from "@/components/ToolSettings";

import { Copy, Database } from "lucide-react";
import { useMemo, useState } from "react";
import { copyToClipboard } from "@/lib/browser";
import type { ToolComponentProps } from "@/tools/types";

const KEYWORDS = [
  "SELECT",
  "FROM",
  "WHERE",
  "INNER JOIN",
  "LEFT JOIN",
  "RIGHT JOIN",
  "JOIN",
  "ON",
  "GROUP BY",
  "ORDER BY",
  "HAVING",
  "LIMIT",
  "INSERT INTO",
  "VALUES",
  "UPDATE",
  "SET",
  "DELETE FROM",
  "AND",
  "OR",
];

function formatSql(raw: string, minify: boolean): string {
  const collapsed = raw.replace(/\s+/g, " ").trim();
  if (minify) return collapsed;
  let out = collapsed;
  for (const kw of KEYWORDS) {
    const re = new RegExp(`\\b${kw}\\b`, "gi");
    out = out.replace(re, `\n${kw}`);
  }
  return out
    .replace(/^\n+/, "")
    .replace(/,\s*/g, ",\n  ")
    .trim();
}

export default function SqlFormatter({ notify }: ToolComponentProps) {
  const [sql, setSql] = useState(
    "select id, name, email from users left join orders on users.id = orders.user_id where users.active = 1 and orders.total > 50 order by orders.created_at desc limit 25;"
  );
  const [minify, setMinify] = useState(false);

  const formatted = useMemo(() => formatSql(sql, minify), [sql, minify]);

  return (
    <div className="studio-card space-y-4 rounded-3xl p-5 sm:p-6">
      <DraftBar scope="sql-formatter" value={{ sql, minify }}
        parse={(raw) => parseSettings({ sql, minify }, {}, raw)}
        apply={(draft) => {
          setSql(draft.sql);
          setMinify(draft.minify);
        }} />
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Database className="size-4 text-[var(--accent)]" />
          <div className="inline-flex rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-0.5 text-xs">
            <button
              type="button"
              onClick={() => setMinify(false)}
              className={`rounded-lg px-3 py-1 font-medium ${
                !minify ? "bg-[var(--bg-surface)] text-[var(--text-primary)]" : "text-[var(--text-muted)]"
              }`}
            >
              Pretty Print
            </button>
            <button
              type="button"
              onClick={() => setMinify(true)}
              className={`rounded-lg px-3 py-1 font-medium ${
                minify ? "bg-[var(--bg-surface)] text-[var(--text-primary)]" : "text-[var(--text-muted)]"
              }`}
            >
              Minify
            </button>
          </div>
        </div>

        <button
          type="button"
          onClick={async () => {
            const ok = await copyToClipboard(formatted);
            notify(ok ? "Copied SQL" : "Clipboard unavailable", ok ? "success" : "warn");
          }}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 py-1.5 text-xs font-semibold text-[var(--accent-contrast)]"
        >
          <Copy className="size-3.5" />
          <span>Copy SQL</span>
        </button>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <textarea
          value={sql}
          onChange={(e) => setSql(e.target.value)}
          rows={11}
          spellCheck={false}
          className="w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3.5 font-[family-name:var(--font-mono)] text-xs"
        />
        <textarea
          readOnly
          value={formatted}
          rows={11}
          spellCheck={false}
          className="w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5 font-[family-name:var(--font-mono)] text-xs"
        />
      </div>
    </div>
  );
}
