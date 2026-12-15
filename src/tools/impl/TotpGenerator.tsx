"use client";

import { Copy, KeyRound } from "lucide-react";
import { useEffect, useState } from "react";
import { copyToClipboard } from "@/lib/browser";
import type { ToolComponentProps } from "@/tools/types";

function decodeBase32(input: string): Uint8Array {
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
  const clean = input.toUpperCase().replace(/[^A-Z2-7]/g, "");
  let bits = "";
  for (const ch of clean) {
    const idx = alphabet.indexOf(ch);
    if (idx >= 0) bits += idx.toString(2).padStart(5, "0");
  }
  const bytes: number[] = [];
  for (let i = 0; i + 8 <= bits.length; i += 8) {
    bytes.push(parseInt(bits.slice(i, i + 8), 2));
  }
  return new Uint8Array(bytes);
}

async function computeTotp(secret: string): Promise<string> {
  const keyBytes = decodeBase32(secret);
  if (keyBytes.length === 0) return "------";
  const step = Math.floor(Date.now() / 1000 / 30);
  const msg = new Uint8Array(8);
  let tmp = step;
  for (let i = 7; i >= 0; i--) {
    msg[i] = tmp & 0xff;
    tmp = Math.floor(tmp / 256);
  }
  const keyBuf = new Uint8Array(keyBytes).buffer;
  const key = await crypto.subtle.importKey(
    "raw",
    keyBuf,
    { name: "HMAC", hash: "SHA-1" },
    false,
    ["sign"]
  );
  const sig = new Uint8Array(await crypto.subtle.sign("HMAC", key, msg));
  const offset = sig[sig.length - 1] & 0x0f;
  const bin =
    ((sig[offset] & 0x7f) << 24) |
    ((sig[offset + 1] & 0xff) << 16) |
    ((sig[offset + 2] & 0xff) << 8) |
    (sig[offset + 3] & 0xff);
  return String(bin % 1_000_000).padStart(6, "0");
}

export default function TotpGenerator({ notify }: ToolComponentProps) {
  const [secret, setSecret] = useState("JBSWY3DPEHPK3PXP");
  const [code, setCode] = useState("------");
  const [remaining, setRemaining] = useState(30);

  useEffect(() => {
    const tick = () => {
      const sec = Math.floor(Date.now() / 1000);
      setRemaining(30 - (sec % 30));
      void computeTotp(secret).then(setCode).catch(() => setCode("------"));
    };
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [secret]);

  return (
    <div className="studio-card space-y-5 rounded-3xl p-5 sm:p-6">
      <div className="space-y-1.5 text-xs">
        <label className="flex items-center gap-2 font-semibold text-[var(--text-primary)]">
          <KeyRound className="size-4 text-[var(--accent)]" />
          Base32 Secret Key (100% local Web Crypto HMAC-SHA1)
        </label>
        <input
          type="text"
          value={secret}
          onChange={(e) => setSecret(e.target.value)}
          className="w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 py-2.5 font-[family-name:var(--font-mono)] text-sm font-bold"
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-5 py-4">
        <div>
          <p className="font-[family-name:var(--font-mono)] text-3xl font-bold tracking-[0.2em] text-[var(--accent)]">
            {code.slice(0, 3)} {code.slice(3)}
          </p>
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            Refreshes in {remaining}s
          </p>
        </div>

        <button
          type="button"
          onClick={async () => {
            const ok = await copyToClipboard(code);
            notify(ok ? `Copied ${code}` : "Clipboard unavailable", ok ? "success" : "warn");
          }}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-[var(--accent-contrast)]"
        >
          <Copy className="size-3.5" />
          <span>Copy Code</span>
        </button>
      </div>
    </div>
  );
}
