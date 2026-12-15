"use client";

import { Copy, Globe } from "lucide-react";
import { useMemo, useState } from "react";
import { copyToClipboard } from "@/lib/browser";
import type { ToolComponentProps } from "@/tools/types";

export default function UrlParser({ stagedInput, notify }: ToolComponentProps) {
  const [urlInput, setUrlInput] = useState<string>(() =>
    stagedInput?.mode === "text" && stagedInput.text
      ? stagedInput.text.trim()
      : "https://weiber.geetarthasarma1.workers.dev/tools/qr-studio/?mode=wifi&theme=light#preview"
  );
  const [rawText, setRawText] = useState("hello world & local=100%");

  const parsed = useMemo(() => {
    try {
      const u = new URL(urlInput.trim());
      return {
        error: null,
        protocol: u.protocol,
        host: u.host,
        pathname: u.pathname,
        hash: u.hash || "—",
        params: Array.from(u.searchParams.entries()),
      };
    } catch {
      return { error: "Enter a full URL starting with http:// or https://", params: [] };
    }
  }, [urlInput]);

  const encoded = useMemo(() => encodeURIComponent(rawText), [rawText]);
  const decoded = useMemo(() => {
    try {
      return decodeURIComponent(rawText);
    } catch {
      return "Invalid percent-encoding";
    }
  }, [rawText]);

  const handleCopy = async (val: string, label: string) => {
    const ok = await copyToClipboard(val);
    notify(ok ? `Copied ${label}` : "Clipboard unavailable", ok ? "success" : "warn");
  };

  return (
    <div className="studio-card space-y-6 rounded-3xl p-5 sm:p-6">
      <div className="space-y-2">
        <div className="flex items-center gap-2 text-xs font-semibold text-[var(--text-primary)]">
          <Globe className="size-4 text-[var(--accent)]" />
          <span>URL Inspector</span>
        </div>
        <input
          type="text"
          value={urlInput}
          onChange={(e) => setUrlInput(e.target.value)}
          className="w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 py-2.5 font-[family-name:var(--font-mono)] text-xs text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
        />
      </div>

      {parsed.error ? (
        <p className="rounded-xl border border-[var(--rose)]/40 bg-[var(--rose)]/10 px-4 py-2.5 text-xs text-[var(--rose)]">
          {parsed.error}
        </p>
      ) : (
        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-4">
            {[
              { label: "Protocol", value: parsed.protocol },
              { label: "Host", value: parsed.host },
              { label: "Path", value: parsed.pathname },
              { label: "Hash", value: parsed.hash },
            ].map((item) => (
              <div
                key={item.label}
                className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 p-3.5"
              >
                <p className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  {item.label}
                </p>
                <p className="mt-1 truncate font-[family-name:var(--font-mono)] text-xs font-semibold text-[var(--text-primary)]">
                  {item.value}
                </p>
              </div>
            ))}
          </div>

          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
            <p className="mb-2 text-xs font-semibold text-[var(--text-primary)]">
              Query Parameters ({parsed.params.length})
            </p>
            {parsed.params.length === 0 ? (
              <p className="text-xs text-[var(--text-muted)]">No query parameters.</p>
            ) : (
              <div className="space-y-1.5">
                {parsed.params.map(([k, v], i) => (
                  <div
                    key={`${k}-${i}`}
                    className="flex items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 px-3 py-1.5 font-[family-name:var(--font-mono)] text-xs"
                  >
                    <span className="font-semibold text-[var(--accent)]">{k}</span>
                    <span className="text-[var(--text-primary)]">{v}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      <div className="space-y-3 border-t border-[var(--border-subtle)] pt-5">
        <p className="text-xs font-semibold text-[var(--text-primary)]">
          Encode / Decode Component
        </p>
        <input
          type="text"
          value={rawText}
          onChange={(e) => setRawText(e.target.value)}
          className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 font-[family-name:var(--font-mono)] text-xs"
        />
        <div className="grid gap-3 sm:grid-cols-2">
          {[
            { label: "Encoded", value: encoded },
            { label: "Decoded", value: decoded },
          ].map((row) => (
            <div
              key={row.label}
              className="flex items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs"
            >
              <div className="min-w-0">
                <span className="text-[10px] font-bold uppercase text-[var(--text-muted)]">
                  {row.label}
                </span>
                <p className="truncate font-[family-name:var(--font-mono)] text-[var(--text-primary)]">
                  {row.value}
                </p>
              </div>
              <button
                type="button"
                onClick={() => void handleCopy(row.value, row.label)}
                className="shrink-0 rounded-lg border border-[var(--border-subtle)] p-1.5 text-[var(--text-secondary)] hover:text-[var(--accent)]"
              >
                <Copy className="size-3.5" />
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
