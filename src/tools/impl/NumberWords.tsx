"use client";

import { Copy, Hash } from "lucide-react";
import { useMemo, useState } from "react";
import { copyToClipboard } from "@/lib/browser";
import type { ToolComponentProps } from "@/tools/types";

const ONES = ["", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen"];
const TENS = ["", "", "twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety"];

function chunkToWords(n: number): string {
  if (n === 0) return "";
  if (n < 20) return ONES[n];
  if (n < 100) return `${TENS[Math.floor(n / 10)]}${n % 10 ? `-${ONES[n % 10]}` : ""}`;
  return `${ONES[Math.floor(n / 100)]} hundred${n % 100 ? ` ${chunkToWords(n % 100)}` : ""}`;
}

function numberToWords(num: number): string {
  if (!Number.isFinite(num) || num < 0 || num > 999_999_999) return "Enter 0 – 999,999,999";
  const n = Math.floor(num);
  if (n === 0) return "zero";
  const parts: string[] = [];
  const millions = Math.floor(n / 1_000_000);
  const thousands = Math.floor((n % 1_000_000) / 1000);
  const rest = n % 1000;
  if (millions) parts.push(`${chunkToWords(millions)} million`);
  if (thousands) parts.push(`${chunkToWords(thousands)} thousand`);
  if (rest) parts.push(chunkToWords(rest));
  return parts.join(" ");
}

function toRoman(num: number): string {
  const n = Math.floor(num);
  if (n < 1 || n > 3999) return "Roman supports 1 – 3999";
  const table: Array<[number, string]> = [
    [1000, "M"], [900, "CM"], [500, "D"], [400, "CD"],
    [100, "C"], [90, "XC"], [50, "L"], [40, "XL"],
    [10, "X"], [9, "IX"], [5, "V"], [4, "IV"], [1, "I"],
  ];
  let rem = n;
  let out = "";
  for (const [val, sym] of table) {
    while (rem >= val) {
      out += sym;
      rem -= val;
    }
  }
  return out;
}

export default function NumberWords({ notify }: ToolComponentProps) {
  const [val, setVal] = useState(2026);
  const words = useMemo(() => numberToWords(val), [val]);
  const roman = useMemo(() => toRoman(val), [val]);

  return (
    <div className="studio-card space-y-5 rounded-3xl p-5 sm:p-6">
      <div className="flex items-center gap-2 text-xs font-semibold text-[var(--text-primary)]">
        <Hash className="size-4 text-[var(--accent)]" />
        <span>Enter Integer</span>
      </div>
      <input
        type="number"
        min={0}
        max={999999999}
        value={val}
        onChange={(e) => setVal(Math.max(0, Number(e.target.value)))}
        className="w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 py-2.5 font-[family-name:var(--font-mono)] text-base font-bold"
      />

      <div className="grid gap-4 sm:grid-cols-2">
        {[
          { label: "English Words", value: words },
          { label: "Roman Numerals", value: roman },
        ].map((card) => (
          <div
            key={card.label}
            className="flex items-center justify-between gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4"
          >
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                {card.label}
              </p>
              <p className="mt-1 font-[family-name:var(--font-mono)] text-sm font-bold capitalize text-[var(--text-primary)]">
                {card.value}
              </p>
            </div>
            <button
              type="button"
              onClick={async () => {
                const ok = await copyToClipboard(card.value);
                notify(ok ? `Copied ${card.label}` : "Clipboard unavailable", ok ? "success" : "warn");
              }}
              className="rounded-lg border border-[var(--border-subtle)] p-2 text-[var(--text-secondary)] hover:text-[var(--accent)]"
            >
              <Copy className="size-3.5" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
