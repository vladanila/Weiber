"use client";

import { ArrowLeftRight, Copy } from "lucide-react";
import { useMemo, useState } from "react";
import { copyToClipboard } from "@/lib/browser";
import type { ToolComponentProps } from "@/tools/types";

function jsonToYaml(val: unknown, indent = 0): string {
  const pad = "  ".repeat(indent);
  if (val === null || val === undefined) return "null";
  if (typeof val === "boolean" || typeof val === "number") return String(val);
  if (typeof val === "string") {
    return /[:#\n"']|^\s|\s$/.test(val) ? JSON.stringify(val) : val;
  }
  if (Array.isArray(val)) {
    if (val.length === 0) return "[]";
    return val
      .map((item) => {
        const sub = jsonToYaml(item, indent + 1);
        return typeof item === "object" && item !== null
          ? `${pad}-\n${sub}`
          : `${pad}- ${sub}`;
      })
      .join("\n");
  }
  if (typeof val === "object") {
    const entries = Object.entries(val as Record<string, unknown>);
    if (entries.length === 0) return "{}";
    return entries
      .map(([k, v]) => {
        if (typeof v === "object" && v !== null && (!Array.isArray(v) || v.length > 0)) {
          return `${pad}${k}:\n${jsonToYaml(v, indent + 1)}`;
        }
        return `${pad}${k}: ${jsonToYaml(v, indent + 1)}`;
      })
      .join("\n");
  }
  return String(val);
}

function parseSimpleYaml(src: string): Record<string, unknown> {
  const root: Record<string, unknown> = {};
  const stack: Array<{ indent: number; obj: Record<string, unknown> }> = [
    { indent: -1, obj: root },
  ];

  for (const rawLine of src.split(/\r?\n/)) {
    if (!rawLine.trim() || rawLine.trim().startsWith("#")) continue;
    const indent = rawLine.search(/\S/);
    const line = rawLine.trim();
    const colonIdx = line.indexOf(":");
    if (colonIdx <= 0) continue;

    while (stack.length > 1 && stack[stack.length - 1].indent >= indent) {
      stack.pop();
    }
    const parent = stack[stack.length - 1].obj;
    const key = line.slice(0, colonIdx).trim();
    const rest = line.slice(colonIdx + 1).trim();

    if (!rest) {
      const child: Record<string, unknown> = {};
      parent[key] = child;
      stack.push({ indent, obj: child });
    } else if (rest === "true") parent[key] = true;
    else if (rest === "false") parent[key] = false;
    else if (rest === "null") parent[key] = null;
    else if (/^-?\d+(\.\d+)?$/.test(rest)) parent[key] = Number(rest);
    else parent[key] = rest.replace(/^["']|["']$/g, "");
  }
  return root;
}

export default function YamlJsonConverter({ stagedInput, notify }: ToolComponentProps) {
  const [mode, setMode] = useState<"json-to-yaml" | "yaml-to-json">(
    stagedInput?.text && !/^[\[{]/.test(stagedInput.text.trim()) ? "yaml-to-json" : "json-to-yaml"
  );
  const [input, setInput] = useState(
    stagedInput?.text ?? JSON.stringify({ app: "Weiber", version: 2, localOnly: true, features: ["pdf", "images"] }, null, 2)
  );

  const output = useMemo(() => {
    try {
      if (mode === "json-to-yaml") {
        return { text: jsonToYaml(JSON.parse(input)), error: null };
      }
      return { text: JSON.stringify(parseSimpleYaml(input), null, 2), error: null };
    } catch (err) {
      return { text: "", error: err instanceof Error ? err.message : "Parse error" };
    }
  }, [input, mode]);

  return (
    <div className="studio-card space-y-4 rounded-3xl p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => {
            if (!output.error && output.text) setInput(output.text);
            setMode((m) => (m === "json-to-yaml" ? "yaml-to-json" : "json-to-yaml"));
          }}
          className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent)]"
        >
          <ArrowLeftRight className="size-3.5 text-[var(--accent)]" />
          <span>{mode === "json-to-yaml" ? "JSON → YAML" : "YAML → JSON"}</span>
        </button>

        <button
          type="button"
          disabled={!output.text}
          onClick={async () => {
            const ok = await copyToClipboard(output.text);
            notify(ok ? "Copied output" : "Clipboard unavailable", ok ? "success" : "warn");
          }}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 py-1.5 text-xs font-semibold text-[var(--accent-contrast)] disabled:opacity-45"
        >
          <Copy className="size-3.5" />
          <span>Copy Output</span>
        </button>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <textarea
          aria-label="Source YAML or JSON"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          rows={12}
          spellCheck={false}
          className="w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3.5 font-[family-name:var(--font-mono)] text-xs text-[var(--text-primary)]"
        />
        <textarea
          aria-label="YAML or JSON output"
          readOnly
          value={output.error ? `Error: ${output.error}` : output.text}
          rows={12}
          spellCheck={false}
          className="w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5 font-[family-name:var(--font-mono)] text-xs text-[var(--text-primary)]"
        />
      </div>
    </div>
  );
}
