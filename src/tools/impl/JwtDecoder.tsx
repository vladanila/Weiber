"use client";

import { Copy, KeyRound, Sparkles } from "lucide-react";
import { useMemo, useState } from "react";
import { copyToClipboard } from "@/lib/browser";
import type { ToolComponentProps } from "@/tools/types";

const SAMPLE_JWT =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJ1c2VyXzEyMyIsIm5hbWUiOiJXZWliZXIgU3R1ZGlvIiwicm9sZSI6ImFkbWluIiwiaWF0IjoxNzM0MDAwMDAwLCJleHAiOjE5OTk5OTk5OTl9.local-signature-preview";

function decodeBase64Url(segment: string): string {
  const padded = segment.replace(/-/g, "+").replace(/_/g, "/");
  const padLen = (4 - (padded.length % 4)) % 4;
  const bin = atob(padded + "=".repeat(padLen));
  const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

export default function JwtDecoder({
  stagedInput,
  notify,
}: ToolComponentProps) {
  const [token, setToken] = useState<string>(() =>
    stagedInput?.mode === "text" && stagedInput.text ? stagedInput.text.trim() : SAMPLE_JWT
  );

  const decoded = useMemo(() => {
    const parts = token.trim().split(".");
    if (parts.length < 2) {
      return { error: "Enter a valid JWT (header.payload.signature)", header: null, payload: null };
    }
    try {
      const header = JSON.parse(decodeBase64Url(parts[0])) as Record<string, unknown>;
      const payload = JSON.parse(decodeBase64Url(parts[1])) as Record<string, unknown>;
      return { error: null, header, payload };
    } catch {
      return { error: "Could not decode Base64Url JSON segments.", header: null, payload: null };
    }
  }, [token]);

  const handleCopy = async (obj: Record<string, unknown> | null, label: string) => {
    if (!obj) return;
    const ok = await copyToClipboard(JSON.stringify(obj, null, 2));
    notify(ok ? `Copied ${label}` : "Clipboard unavailable", ok ? "success" : "warn");
  };

  return (
    <div className="studio-card overflow-hidden rounded-3xl p-5 sm:p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-semibold text-[var(--text-primary)]">
          <KeyRound className="size-4 text-[var(--accent)]" />
          <span>Paste JWT Token (100% local — never transmitted)</span>
        </div>
        <button
          type="button"
          onClick={() => setToken(SAMPLE_JWT)}
          className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
        >
          <Sparkles className="size-3.5 text-[var(--amber)]" />
          <span>Sample JWT</span>
        </button>
      </div>

      <textarea
        value={token}
        onChange={(e) => setToken(e.target.value)}
        rows={3}
        spellCheck={false}
        className="w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3.5 font-[family-name:var(--font-mono)] text-xs text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
      />

      {decoded.error ? (
        <p className="rounded-xl border border-[var(--rose)]/40 bg-[var(--rose)]/10 px-4 py-3 text-xs text-[var(--rose)]">
          {decoded.error}
        </p>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 p-4">
            <div className="flex items-center justify-between">
              <span className="font-[family-name:var(--font-mono)] text-xs font-bold uppercase text-[var(--accent)]">
                Header
              </span>
              <button
                type="button"
                onClick={() => void handleCopy(decoded.header, "Header JSON")}
                className="inline-flex items-center gap-1 text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              >
                <Copy className="size-3" />
                Copy
              </button>
            </div>
            <pre className="overflow-x-auto font-[family-name:var(--font-mono)] text-xs text-[var(--text-primary)]">
              {JSON.stringify(decoded.header, null, 2)}
            </pre>
          </div>

          <div className="space-y-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 p-4">
            <div className="flex items-center justify-between">
              <span className="font-[family-name:var(--font-mono)] text-xs font-bold uppercase text-[var(--sky)]">
                Payload
              </span>
              <button
                type="button"
                onClick={() => void handleCopy(decoded.payload, "Payload JSON")}
                className="inline-flex items-center gap-1 text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              >
                <Copy className="size-3" />
                Copy
              </button>
            </div>
            <pre className="overflow-x-auto font-[family-name:var(--font-mono)] text-xs text-[var(--text-primary)]">
              {JSON.stringify(decoded.payload, null, 2)}
            </pre>
          </div>
        </div>
      )}
    </div>
  );
}
