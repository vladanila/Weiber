"use client";

import { Network } from "lucide-react";
import { useMemo, useState } from "react";

function intToIp(n: number): string {
  return [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255].join(".");
}

export default function CidrCalc() {
  const [cidr, setCidr] = useState("192.168.1.42/24");

  const info = useMemo(() => {
    const m = cidr.trim().match(/^(\d+)\.(\d+)\.(\d+)\.(\d+)\/(\d+)$/);
    if (!m) return { error: "Enter IPv4 CIDR like 192.168.1.0/24" };
    const octets = [Number(m[1]), Number(m[2]), Number(m[3]), Number(m[4])];
    const prefix = Number(m[5]);
    if (octets.some((o) => o > 255) || prefix < 0 || prefix > 32) {
      return { error: "Invalid IPv4 octet or prefix (0–32)" };
    }
    const ipInt =
      ((octets[0] << 24) | (octets[1] << 16) | (octets[2] << 8) | octets[3]) >>> 0;
    const mask = prefix === 0 ? 0 : (0xffffffff << (32 - prefix)) >>> 0;
    const network = (ipInt & mask) >>> 0;
    const broadcast = (network | (~mask >>> 0)) >>> 0;
    const total = Math.pow(2, 32 - prefix);
    const usable = prefix >= 31 ? total : Math.max(0, total - 2);

    return {
      error: null,
      network: intToIp(network),
      broadcast: intToIp(broadcast),
      mask: intToIp(mask),
      firstHost: prefix >= 31 ? intToIp(network) : intToIp(network + 1),
      lastHost: prefix >= 31 ? intToIp(broadcast) : intToIp(broadcast - 1),
      total: total.toLocaleString(),
      usable: usable.toLocaleString(),
    };
  }, [cidr]);

  return (
    <div className="studio-card space-y-5 rounded-3xl p-5 sm:p-6">
      <div className="flex items-center gap-2 text-xs font-semibold text-[var(--text-primary)]">
        <Network className="size-4 text-[var(--accent)]" />
        <span>IPv4 CIDR Block</span>
      </div>
      <input
        type="text"
        value={cidr}
        onChange={(e) => setCidr(e.target.value)}
        className="w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 py-2.5 font-[family-name:var(--font-mono)] text-sm font-bold"
      />

      {info.error ? (
        <p className="rounded-xl border border-[var(--rose)]/40 bg-[var(--rose)]/10 px-4 py-2.5 text-xs text-[var(--rose)]">
          {info.error}
        </p>
      ) : (
        <div className="grid gap-3 sm:grid-cols-3">
          {[
            { label: "Network Address", value: info.network },
            { label: "Broadcast Address", value: info.broadcast },
            { label: "Subnet Mask", value: info.mask },
            { label: "First Usable Host", value: info.firstHost },
            { label: "Last Usable Host", value: info.lastHost },
            { label: "Usable / Total Hosts", value: `${info.usable} / ${info.total}` },
          ].map((row) => (
            <div
              key={row.label}
              className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 p-3.5"
            >
              <p className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                {row.label}
              </p>
              <p className="mt-1 font-[family-name:var(--font-mono)] text-xs font-bold text-[var(--text-primary)]">
                {row.value}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
