"use client";

import { Copy, FileCode2 } from "lucide-react";
import { useMemo, useState } from "react";
import { copyToClipboard } from "@/lib/browser";
import type { ToolComponentProps } from "@/tools/types";

function capitalize(str: string): string {
  return str.charAt(0).toUpperCase() + str.slice(1);
}

function inferTs(name: string, val: unknown, out: string[]): string {
  if (val === null) return "null";
  if (Array.isArray(val)) {
    if (val.length === 0) return "unknown[]";
    return `${inferTs(`${name}Item`, val[0], out)}[]`;
  }
  if (typeof val === "object") {
    const ifaceName = capitalize(name.replace(/[^a-zA-Z0-9]/g, "") || "Root");
    const lines = Object.entries(val as Record<string, unknown>).map(
      ([k, v]) => `  ${/^[a-zA-Z_$][\w$]*$/.test(k) ? k : JSON.stringify(k)}: ${inferTs(k, v, out)};`
    );
    out.push(`export interface ${ifaceName} {\n${lines.join("\n")}\n}`);
    return ifaceName;
  }
  return typeof val;
}

export default function JsonToTs({ stagedInput, notify }: ToolComponentProps) {
  const [rootName, setRootName] = useState("RootPayload");
  const [jsonText, setJsonText] = useState(
    stagedInput?.text ?? JSON.stringify(
      { id: 1, name: "Weiber", active: true, tags: ["local", "offline"], meta: { count: 85 } },
      null,
      2
    )
  );

  const result = useMemo(() => {
    try {
      const parsed = JSON.parse(jsonText);
      const interfaces: string[] = [];
      inferTs(rootName, parsed, interfaces);
      return { code: interfaces.reverse().join("\n\n"), error: null };
    } catch (err) {
      return { code: "", error: err instanceof Error ? err.message : "Invalid JSON" };
    }
  }, [jsonText, rootName]);

  return (
    <div className="studio-card space-y-4 rounded-3xl p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs">
          <FileCode2 className="size-4 text-[var(--accent)]" />
          <input
            type="text"
            value={rootName}
            onChange={(e) => setRootName(e.target.value || "Root")}
            className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 font-[family-name:var(--font-mono)] text-xs font-semibold"
          />
        </div>

        <button
          type="button"
          disabled={!result.code}
          onClick={async () => {
            const ok = await copyToClipboard(result.code);
            notify(ok ? "Copied TypeScript interfaces" : "Clipboard unavailable", ok ? "success" : "warn");
          }}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 py-1.5 text-xs font-semibold text-[var(--accent-contrast)] disabled:opacity-45"
        >
          <Copy className="size-3.5" />
          <span>Copy TypeScript</span>
        </button>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <textarea
          aria-label="Source JSON"
          value={jsonText}
          onChange={(e) => setJsonText(e.target.value)}
          rows={12}
          spellCheck={false}
          className="w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3.5 font-[family-name:var(--font-mono)] text-xs text-[var(--text-primary)]"
        />
        <textarea
          aria-label="TypeScript output"
          readOnly
          value={result.error ? `Error: ${result.error}` : result.code}
          rows={12}
          spellCheck={false}
          className="w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5 font-[family-name:var(--font-mono)] text-xs text-[var(--text-primary)]"
        />
      </div>
    </div>
  );
}
