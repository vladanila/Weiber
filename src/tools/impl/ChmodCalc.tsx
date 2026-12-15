"use client";

import { Copy, Shield } from "lucide-react";
import { useState } from "react";
import { copyToClipboard } from "@/lib/browser";
import type { ToolComponentProps } from "@/tools/types";

type Role = "owner" | "group" | "public";
type Perm = "r" | "w" | "x";

export default function ChmodCalc({ notify }: ToolComponentProps) {
  const [bits, setBits] = useState<Record<Role, Record<Perm, boolean>>>({
    owner: { r: true, w: true, x: true },
    group: { r: true, w: false, x: true },
    public: { r: true, w: false, x: true },
  });

  const calcDigit = (p: Record<Perm, boolean>) =>
    (p.r ? 4 : 0) + (p.w ? 2 : 0) + (p.x ? 1 : 0);

  const calcSym = (p: Record<Perm, boolean>) =>
    `${p.r ? "r" : "-"}${p.w ? "w" : "-"}${p.x ? "x" : "-"}`;

  const octal = `${calcDigit(bits.owner)}${calcDigit(bits.group)}${calcDigit(bits.public)}`;
  const symbolic = `-${calcSym(bits.owner)}${calcSym(bits.group)}${calcSym(bits.public)}`;

  const toggle = (role: Role, perm: Perm) => {
    setBits((prev) => ({
      ...prev,
      [role]: { ...prev[role], [perm]: !prev[role][perm] },
    }));
  };

  return (
    <div className="studio-card space-y-6 rounded-3xl p-5 sm:p-6">
      <div className="grid gap-4 sm:grid-cols-3">
        {(["owner", "group", "public"] as const).map((role) => (
          <div
            key={role}
            className="space-y-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 p-4"
          >
            <p className="text-xs font-bold uppercase tracking-wider text-[var(--text-primary)]">
              {role}
            </p>
            {(
              [
                { k: "r", label: "Read (4)" },
                { k: "w", label: "Write (2)" },
                { k: "x", label: "Execute (1)" },
              ] as const
            ).map(({ k, label }) => (
              <label key={k} className="flex cursor-pointer items-center gap-2.5 text-xs">
                <input
                  type="checkbox"
                  checked={bits[role][k]}
                  onChange={() => toggle(role, k)}
                  className="size-4 accent-[var(--accent)]"
                />
                <span className="text-[var(--text-secondary)]">{label}</span>
              </label>
            ))}
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-5 py-4">
        <div className="flex items-center gap-4">
          <Shield className="size-5 text-[var(--accent)]" />
          <div>
            <p className="font-[family-name:var(--font-mono)] text-xl font-bold text-[var(--text-primary)]">
              chmod {octal}
            </p>
            <p className="font-[family-name:var(--font-mono)] text-xs text-[var(--text-muted)]">
              Symbolic: {symbolic}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={async () => {
            const ok = await copyToClipboard(`chmod ${octal}`);
            notify(ok ? `Copied "chmod ${octal}"` : "Clipboard unavailable", ok ? "success" : "warn");
          }}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-[var(--accent-contrast)]"
        >
          <Copy className="size-3.5" />
          <span>Copy Command</span>
        </button>
      </div>
    </div>
  );
}
