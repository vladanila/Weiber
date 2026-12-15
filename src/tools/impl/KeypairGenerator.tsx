"use client";

import { Copy, Key, RefreshCw } from "lucide-react";
import { useState } from "react";
import { copyToClipboard } from "@/lib/browser";
import type { ToolComponentProps } from "@/tools/types";

function toPem(buf: ArrayBuffer, label: string): string {
  const b64 = btoa(String.fromCharCode(...new Uint8Array(buf)));
  const lines = b64.match(/.{1,64}/g)?.join("\n") ?? b64;
  return `-----BEGIN ${label}-----\n${lines}\n-----END ${label}-----`;
}

export default function KeypairGenerator({ notify }: ToolComponentProps) {
  const [alg, setAlg] = useState<"ECDSA-P256" | "RSA-2048">("ECDSA-P256");
  const [pubPem, setPubPem] = useState("");
  const [privPem, setPrivPem] = useState("");
  const [busy, setBusy] = useState(false);

  const generate = async () => {
    setBusy(true);
    try {
      const pair =
        alg === "ECDSA-P256"
          ? await crypto.subtle.generateKey(
              { name: "ECDSA", namedCurve: "P-256" },
              true,
              ["sign", "verify"]
            )
          : await crypto.subtle.generateKey(
              {
                name: "RSASSA-PKCS1-v1_5",
                modulusLength: 2048,
                publicExponent: new Uint8Array([1, 0, 1]),
                hash: "SHA-256",
              },
              true,
              ["sign", "verify"]
            );
      const spki = await crypto.subtle.exportKey("spki", pair.publicKey);
      const pkcs8 = await crypto.subtle.exportKey("pkcs8", pair.privateKey);
      setPubPem(toPem(spki, "PUBLIC KEY"));
      setPrivPem(toPem(pkcs8, "PRIVATE KEY"));
      notify(`Generated ${alg} key pair locally`, "success");
    } catch {
      notify("Web Crypto key generation failed", "warn");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="studio-card space-y-5 rounded-3xl p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-0.5 text-xs">
          {(["ECDSA-P256", "RSA-2048"] as const).map((a) => (
            <button
              key={a}
              type="button"
              onClick={() => setAlg(a)}
              className={`rounded-lg px-3 py-1.5 font-semibold ${
                alg === a ? "bg-[var(--bg-surface)] text-[var(--text-primary)]" : "text-[var(--text-muted)]"
              }`}
            >
              {a}
            </button>
          ))}
        </div>

        <button
          type="button"
          disabled={busy}
          onClick={() => void generate()}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-[var(--accent-contrast)] disabled:opacity-45"
        >
          <RefreshCw className="size-3.5" />
          <span>{busy ? "Generating…" : "Generate Key Pair"}</span>
        </button>
      </div>

      {!pubPem ? (
        <div className="flex min-h-[180px] flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-elevated)]/40 p-6 text-center text-xs text-[var(--text-muted)]">
          <Key className="size-7 text-[var(--accent)]" />
          <p className="mt-2">Click Generate Key Pair to mint SPKI Public + PKCS#8 Private PEM keys via Web Crypto.</p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {[
            { label: "Public Key (PEM)", val: pubPem },
            { label: "Private Key (PEM)", val: privPem },
          ].map((k) => (
            <div key={k.label} className="space-y-2">
              <div className="flex items-center justify-between text-xs font-semibold">
                <span>{k.label}</span>
                <button
                  type="button"
                  onClick={async () => {
                    const ok = await copyToClipboard(k.val);
                    notify(ok ? `Copied ${k.label}` : "Clipboard unavailable", ok ? "success" : "warn");
                  }}
                  className="inline-flex items-center gap-1 text-[var(--accent)] hover:underline"
                >
                  <Copy className="size-3" />
                  Copy
                </button>
              </div>
              <textarea
                readOnly
                rows={8}
                value={k.val}
                className="w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3 font-[family-name:var(--font-mono)] text-[11px]"
              />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
