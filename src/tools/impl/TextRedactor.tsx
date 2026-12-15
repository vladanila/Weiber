"use client";

import { Copy, ShieldAlert } from "lucide-react";
import { useMemo, useState } from "react";
import { copyToClipboard } from "@/lib/browser";
import type { ToolComponentProps } from "@/tools/types";

export default function TextRedactor({ notify }: ToolComponentProps) {
  const [input, setInput] = useState(
    "Contact jane.doe@example.com or +1-555-019-2834 from IP 192.168.1.25 regarding card 4111-2222-3333-4444."
  );
  const [maskEmails, setMaskEmails] = useState(true);
  const [maskPhones, setMaskPhones] = useState(true);
  const [maskIps, setMaskIps] = useState(true);
  const [maskCards, setMaskCards] = useState(true);

  const redacted = useMemo(() => {
    let out = input;
    if (maskEmails) out = out.replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, "[EMAIL REDACTED]");
    if (maskCards) out = out.replace(/\b(?:\d[ -]*?){13,16}\b/g, "[CARD REDACTED]");
    if (maskIps) out = out.replace(/\b(?:\d{1,3}\.){3}\d{1,3}\b/g, "[IP REDACTED]");
    if (maskPhones) out = out.replace(/\+?\d[\d\s\-()]{7,}\d/g, "[PHONE REDACTED]");
    return out;
  }, [input, maskEmails, maskPhones, maskIps, maskCards]);

  return (
    <div className="studio-card space-y-4 rounded-3xl p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <ShieldAlert className="size-4 text-[var(--accent)]" />
          {[
            { label: "Emails", val: maskEmails, set: setMaskEmails },
            { label: "Phones", val: maskPhones, set: setMaskPhones },
            { label: "IPs", val: maskIps, set: setMaskIps },
            { label: "Cards", val: maskCards, set: setMaskCards },
          ].map((opt) => (
            <label key={opt.label} className="flex cursor-pointer items-center gap-1.5">
              <input
                type="checkbox"
                checked={opt.val}
                onChange={(e) => opt.set(e.target.checked)}
                className="accent-[var(--accent)]"
              />
              <span>{opt.label}</span>
            </label>
          ))}
        </div>

        <button
          type="button"
          onClick={async () => {
            const ok = await copyToClipboard(redacted);
            notify(ok ? "Copied redacted text" : "Clipboard unavailable", ok ? "success" : "warn");
          }}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 py-1.5 text-xs font-semibold text-[var(--accent-contrast)]"
        >
          <Copy className="size-3.5" />
          <span>Copy Redacted</span>
        </button>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          rows={8}
          className="w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3.5 font-[family-name:var(--font-mono)] text-xs"
        />
        <textarea
          readOnly
          value={redacted}
          rows={8}
          className="w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5 font-[family-name:var(--font-mono)] text-xs"
        />
      </div>
    </div>
  );
}
