"use client";

import { Copy, Filter } from "lucide-react";
import { useMemo, useState } from "react";
import { copyToClipboard } from "@/lib/browser";
import type { ToolComponentProps } from "@/tools/types";

type EntityKind = "emails" | "urls" | "numbers" | "hashtags";

export default function ExtractEntities({ notify }: ToolComponentProps) {
  const [kind, setKind] = useState<EntityKind>("emails");
  const [text, setText] = useState(
    "Reach support@weiber.local or docs@example.org! Visit https://weiber.geetarthasarma1.workers.dev or https://github.com/vladanila/Weiber #localfirst #privacy 2026."
  );

  const items = useMemo(() => {
    const patterns: Record<EntityKind, RegExp> = {
      emails: /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi,
      urls: /https?:\/\/[^\s"'<>]+/gi,
      numbers: /-?\d+(?:\.\d+)?/g,
      hashtags: /#[a-zA-Z0-9_]+/g,
    };
    return Array.from(new Set(text.match(patterns[kind]) ?? []));
  }, [text, kind]);

  return (
    <div className="studio-card space-y-4 rounded-3xl p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <Filter className="mr-1 size-4 text-[var(--accent)]" />
          {(["emails", "urls", "numbers", "hashtags"] as const).map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => setKind(k)}
              className={`rounded-xl border px-3 py-1.5 text-xs font-semibold capitalize ${
                kind === k
                  ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
                  : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]"
              }`}
            >
              {k}
            </button>
          ))}
        </div>

        <button
          type="button"
          disabled={items.length === 0}
          onClick={async () => {
            const ok = await copyToClipboard(items.join("\n"));
            notify(ok ? `Copied ${items.length} ${kind}` : "Clipboard unavailable", ok ? "success" : "warn");
          }}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 py-1.5 text-xs font-semibold text-[var(--accent-contrast)] disabled:opacity-45"
        >
          <Copy className="size-3.5" />
          <span>Copy All ({items.length})</span>
        </button>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={9}
          className="w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3.5 font-[family-name:var(--font-mono)] text-xs"
        />
        <textarea
          readOnly
          value={items.join("\n")}
          rows={9}
          placeholder="No matches found…"
          className="w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5 font-[family-name:var(--font-mono)] text-xs"
        />
      </div>
    </div>
  );
}
