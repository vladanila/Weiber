"use client";

import { DecodeText, Odometer } from "@/components/MotionControls";

import { WorkspaceSplit } from "@/components/WorkspaceSplit";

import { Copy, Download, RefreshCw } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { copyToClipboard, downloadText } from "@/lib/browser";
import type { ToolComponentProps } from "@/tools/types";

type TokenKind = "uuid-v4" | "hex-32" | "base64url-32" | "prefixed-key";

function makeToken(kind: TokenKind, uppercase: boolean, stripHyphens: boolean): string {
  if (kind === "uuid-v4") {
    let val =
      typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
        ? crypto.randomUUID()
        : Array.from(crypto.getRandomValues(new Uint8Array(16)))
            .map((b) => b.toString(16).padStart(2, "0"))
            .join("");
    if (stripHyphens) val = val.replace(/-/g, "");
    return uppercase ? val.toUpperCase() : val;
  }

  const bytes = new Uint8Array(kind === "prefixed-key" ? 24 : 32);
  crypto.getRandomValues(bytes);

  if (kind === "hex-32") {
    const hex = Array.from(bytes)
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
    return uppercase ? hex.toUpperCase() : hex;
  }

  let bin = "";
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  const b64url = btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  return kind === "prefixed-key" ? `wb_live_${b64url}` : b64url;
}

export default function UuidGenerator({ notify }: ToolComponentProps) {
  const [kind, setKind] = useState<TokenKind>("uuid-v4");
  const [count, setCount] = useState(8);
  const [uppercase, setUppercase] = useState(false);
  const [stripHyphens, setStripHyphens] = useState(false);
  const [tokens, setTokens] = useState<string[]>([]);

  const generateBatch = useCallback(() => {
    const next = Array.from({ length: count }, () =>
      makeToken(kind, uppercase, stripHyphens)
    );
    setTokens(next);
  }, [count, kind, uppercase, stripHyphens]);

  useEffect(() => {
    const t = window.setTimeout(generateBatch, 0);
    return () => window.clearTimeout(t);
  }, [generateBatch]);

  const joined = tokens.join("\n");

  return (
    <div className="studio-card overflow-hidden rounded-3xl">
      <div data-workspace-bar className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 px-4 py-3 sm:px-6">
        <button
          type="button"
          onClick={generateBatch}
          className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent)]"
        >
          <RefreshCw className="size-3.5 text-[var(--accent)]" />
          <span>Generate New ({count})</span>
        </button>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={!joined}
            onClick={() => {
              void copyToClipboard(joined).then((ok) =>
                notify(ok ? `Copied ${tokens.length} IDs` : "Clipboard unavailable", ok ? "success" : "warn")
              );
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 py-1.5 text-xs font-semibold text-[var(--text-primary)]"
          >
            <Copy className="size-3.5" />
            <span>Copy All</span>
          </button>
          <button
            type="button"
            disabled={!joined}
            onClick={() => downloadText(joined, `weiber-${kind}.txt`, "text/plain")}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 py-1.5 text-xs font-semibold text-[var(--accent-contrast)]"
          >
            <Download className="size-3.5" />
            <span>Download .txt</span>
          </button>
        </div>
      </div>

      <WorkspaceSplit initial={290}>
        <div className="border-b border-[var(--border-subtle)] p-5 sm:p-6 lg:border-b-0 lg:border-r">
          <div className="space-y-2">
            {tokens.map((tok, i) => (
              <div
                key={i}
                className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2"
              >
                <span className="truncate font-[family-name:var(--font-mono)] text-xs font-semibold text-[var(--text-primary)]">
                  {kind === "uuid-v4" && i < 8 ? <DecodeText text={tok} /> : tok}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    void copyToClipboard(tok).then((ok) =>
                      notify(ok ? "Copied token" : "Clipboard unavailable", ok ? "success" : "warn")
                    );
                  }}
                  className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 py-1 text-[11px] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                >
                  <Copy className="size-3" />
                  Copy
                </button>
              </div>
            ))}
          </div>
        </div>

        <aside className="space-y-4 bg-[var(--bg-elevated)]/40 p-5 text-xs">
          <div className="space-y-1.5">
            <span className="block font-semibold text-[var(--text-primary)]">Format</span>
            <div className="space-y-1.5">
              {(
                [
                  { id: "uuid-v4", label: "UUID v4 (RFC 4122)" },
                  { id: "hex-32", label: "256-bit Hex Token" },
                  { id: "base64url-32", label: "Base64url Secret" },
                  { id: "prefixed-key", label: "API Key (wb_live_…)" },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  aria-pressed={kind === opt.id}
                  onClick={() => setKind(opt.id)}
                  className={`w-full rounded-xl border px-3 py-2 text-left font-medium ${
                    kind === opt.id
                      ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)] font-semibold"
                      : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex justify-between">
              <span className="font-semibold text-[var(--text-primary)]">Batch Count</span>
              <span className="font-[family-name:var(--font-mono)] font-bold text-[var(--accent)]">
                <Odometer value={count} />
              </span>
            </div>
            <input
              type="range"
              min={1}
              max={30}
              value={count}
              onChange={(e) => setCount(Number(e.target.value))}
              className="w-full accent-[var(--accent)]"
            />
          </div>

          {(kind === "uuid-v4" || kind === "hex-32") && (
            <label className="flex cursor-pointer items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2">
              <span className="font-medium text-[var(--text-primary)]">Uppercase</span>
              <input
                type="checkbox"
                checked={uppercase}
                onChange={(e) => setUppercase(e.target.checked)}
                className="size-4 accent-[var(--accent)]"
              />
            </label>
          )}

          {kind === "uuid-v4" && (
            <label className="flex cursor-pointer items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2">
              <span className="font-medium text-[var(--text-primary)]">Remove Hyphens</span>
              <input
                type="checkbox"
                checked={stripHyphens}
                onChange={(e) => setStripHyphens(e.target.checked)}
                className="size-4 accent-[var(--accent)]"
              />
            </label>
          )}
        </aside>
      </WorkspaceSplit>
    </div>
  );
}
