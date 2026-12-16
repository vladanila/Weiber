"use client";

import { ArrowLeftRight, Copy } from "lucide-react";
import { useMemo, useState } from "react";
import { copyToClipboard } from "@/lib/browser";
import type { ToolComponentProps } from "@/tools/types";

function flattenObj(
  obj: unknown,
  prefix = "",
  out: Record<string, unknown> = {}
): Record<string, unknown> {
  if (obj && typeof obj === "object" && !Array.isArray(obj)) {
    for (const [k, v] of Object.entries(obj)) {
      const nextKey = prefix ? `${prefix}.${k}` : k;
      flattenObj(v, nextKey, out);
    }
  } else if (Array.isArray(obj)) {
    obj.forEach((item, idx) => flattenObj(item, `${prefix}[${idx}]`, out));
  } else {
    out[prefix] = obj;
  }
  return out;
}

function unflattenObj(flat: Record<string, unknown>): Record<string, unknown> {
  const root: Record<string, unknown> = {};
  for (const [path, val] of Object.entries(flat)) {
    const parts = path.replace(/\[(\d+)\]/g, ".$1").split(".");
    let cur: Record<string, unknown> = root;
    parts.forEach((p, i) => {
      if (i === parts.length - 1) {
        cur[p] = val;
      } else {
        if (!cur[p] || typeof cur[p] !== "object") cur[p] = {};
        cur = cur[p] as Record<string, unknown>;
      }
    });
  }
  return root;
}

export default function JsonFlatten({ stagedInput, notify }: ToolComponentProps) {
  const [mode, setMode] = useState<"flatten" | "unflatten">("flatten");
  const [input, setInput] = useState(
    stagedInput?.text ?? JSON.stringify({ user: { name: "Weiber", prefs: { theme: "light", tools: 120 } } }, null, 2)
  );

  const result = useMemo(() => {
    try {
      const parsed = JSON.parse(input);
      const out =
        mode === "flatten"
          ? flattenObj(parsed)
          : unflattenObj(parsed as Record<string, unknown>);
      return { text: JSON.stringify(out, null, 2), error: null };
    } catch (err) {
      return { text: "", error: err instanceof Error ? err.message : "Invalid JSON" };
    }
  }, [input, mode]);

  return (
    <div className="studio-card space-y-4 rounded-3xl p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => {
            if (!result.error && result.text) setInput(result.text);
            setMode((m) => (m === "flatten" ? "unflatten" : "flatten"));
          }}
          className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 py-1.5 text-xs font-semibold text-[var(--text-primary)]"
        >
          <ArrowLeftRight className="size-3.5 text-[var(--accent)]" />
          <span>{mode === "flatten" ? "Flatten Keys" : "Unflatten Keys"}</span>
        </button>

        <button
          type="button"
          disabled={!result.text}
          onClick={async () => {
            const ok = await copyToClipboard(result.text);
            notify(ok ? "Copied JSON" : "Clipboard unavailable", ok ? "success" : "warn");
          }}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 py-1.5 text-xs font-semibold text-[var(--accent-contrast)] disabled:opacity-45"
        >
          <Copy className="size-3.5" />
          <span>Copy JSON</span>
        </button>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <textarea
          aria-label="Source JSON"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          rows={11}
          spellCheck={false}
          className="w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3.5 font-[family-name:var(--font-mono)] text-xs"
        />
        <textarea
          aria-label="Transformed JSON output"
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
