"use client";

import { Copy, Search } from "lucide-react";
import { useMemo, useState } from "react";
import { copyToClipboard } from "@/lib/browser";
import type { ToolComponentProps } from "@/tools/types";

function evalJsonPath(data: unknown, path: string): unknown {
  const clean = path.trim().replace(/^\$\.?/, "");
  if (!clean) return data;
  const parts = clean.split(".");
  let current: unknown[] = [data];

  for (const part of parts) {
    const next: unknown[] = [];
    const arrMatch = part.match(/^([a-zA-Z0-9_-]+)?\[(\*|\d+)\]$/);
    for (const item of current) {
      if (arrMatch) {
        const prop = arrMatch[1];
        const idx = arrMatch[2];
        const target =
          prop && item && typeof item === "object"
            ? (item as Record<string, unknown>)[prop]
            : item;
        if (Array.isArray(target)) {
          if (idx === "*") next.push(...target);
          else if (target[Number(idx)] !== undefined) next.push(target[Number(idx)]);
        }
      } else if (item && typeof item === "object" && part in (item as Record<string, unknown>)) {
        next.push((item as Record<string, unknown>)[part]);
      }
    }
    current = next;
  }
  return current.length === 1 ? current[0] : current;
}

export default function JsonPathTester({ stagedInput, notify }: ToolComponentProps) {
  const [path, setPath] = useState("$.tools[*].name");
  const [jsonText, setJsonText] = useState(
    stagedInput?.text ?? JSON.stringify(
      {
        studio: "Weiber",
        tools: [
          { name: "PDF Studio", category: "pdf" },
          { name: "QR Scanner", category: "utilities" },
          { name: "Curl Converter", category: "developer" },
        ],
      },
      null,
      2
    )
  );

  const result = useMemo(() => {
    try {
      const data = JSON.parse(jsonText);
      const matched = evalJsonPath(data, path);
      return { text: JSON.stringify(matched, null, 2), error: null };
    } catch (err) {
      return { text: "", error: err instanceof Error ? err.message : "Invalid JSON" };
    }
  }, [jsonText, path]);

  return (
    <div className="studio-card space-y-4 rounded-3xl p-5 sm:p-6">
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-[var(--accent)]" />
          <input
            type="text"
            value={path}
            onChange={(e) => setPath(e.target.value)}
            placeholder="$.tools[*].name"
            className="w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] py-2.5 pl-10 pr-4 font-[family-name:var(--font-mono)] text-xs font-bold"
          />
        </div>
        <button
          type="button"
          disabled={!result.text}
          onClick={async () => {
            const ok = await copyToClipboard(result.text);
            notify(ok ? "Copied matched JSON" : "Clipboard unavailable", ok ? "success" : "warn");
          }}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 py-2.5 text-xs font-semibold text-[var(--accent-contrast)] disabled:opacity-45"
        >
          <Copy className="size-3.5" />
          <span>Copy Match</span>
        </button>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <textarea
          aria-label="Source JSON"
          value={jsonText}
          onChange={(e) => setJsonText(e.target.value)}
          rows={11}
          spellCheck={false}
          className="w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3.5 font-[family-name:var(--font-mono)] text-xs"
        />
        <textarea
          aria-label="JSONPath result output"
          readOnly
          value={result.error ? `Error: ${result.error}` : result.text}
          rows={11}
          spellCheck={false}
          className="w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5 font-[family-name:var(--font-mono)] text-xs"
        />
      </div>
    </div>
  );
}
