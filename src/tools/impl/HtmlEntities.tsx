"use client";

import { ArrowLeftRight, Copy } from "lucide-react";
import { useMemo, useState } from "react";
import { copyToClipboard } from "@/lib/browser";
import type { ToolComponentProps } from "@/tools/types";

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function unescapeHtml(s: string): string {
  return s
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&amp;/g, "&");
}

export default function HtmlEntities({ notify }: ToolComponentProps) {
  const [mode, setMode] = useState<"escape" | "unescape">("escape");
  const [input, setInput] = useState(`<div class="card">Weiber & "Local" Studio</div>`);

  const output = useMemo(
    () => (mode === "escape" ? escapeHtml(input) : unescapeHtml(input)),
    [input, mode]
  );

  return (
    <div className="studio-card space-y-4 rounded-3xl p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => {
            setInput(output);
            setMode((m) => (m === "escape" ? "unescape" : "escape"));
          }}
          className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 py-1.5 text-xs font-semibold text-[var(--text-primary)]"
        >
          <ArrowLeftRight className="size-3.5 text-[var(--accent)]" />
          <span>{mode === "escape" ? "HTML → Entities" : "Entities → HTML"}</span>
        </button>

        <button
          type="button"
          onClick={async () => {
            const ok = await copyToClipboard(output);
            notify(ok ? "Copied result" : "Clipboard unavailable", ok ? "success" : "warn");
          }}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 py-1.5 text-xs font-semibold text-[var(--accent-contrast)]"
        >
          <Copy className="size-3.5" />
          <span>Copy Output</span>
        </button>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          rows={9}
          spellCheck={false}
          className="w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3.5 font-[family-name:var(--font-mono)] text-xs"
        />
        <textarea
          readOnly
          value={output}
          rows={9}
          spellCheck={false}
          className="w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5 font-[family-name:var(--font-mono)] text-xs"
        />
      </div>
    </div>
  );
}
