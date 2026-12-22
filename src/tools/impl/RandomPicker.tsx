"use client";

import { DecodeText, Odometer } from "@/components/MotionControls";

import { Dices, Shuffle } from "lucide-react";
import { useState } from "react";
import { getCryptoRandomInt } from "@/lib/utilityTools";
import type { ToolComponentProps } from "@/tools/types";

const DEFAULT_LIST = "Option A\nOption B\nOption C\nOption D\nOption E";

export default function RandomPicker({ notify }: ToolComponentProps) {
  const [itemsText, setItemsText] = useState(DEFAULT_LIST);
  const [winner, setWinner] = useState<string | null>(null);

  const [minInt, setMinInt] = useState(1);
  const [maxInt, setMaxInt] = useState(100);
  const [rolledInt, setRolledInt] = useState<number | null>(null);

  const [diceSides, setDiceSides] = useState<number>(6);
  const [diceRoll, setDiceRoll] = useState<number | null>(null);

  const pickWinner = () => {
    const items = itemsText
      .split(/\r?\n/)
      .map((s) => s.trim())
      .filter(Boolean);
    if (items.length === 0) {
      notify("Enter at least one line to pick from", "warn");
      return;
    }
    const chosen = items[getCryptoRandomInt(items.length)];
    setWinner(chosen);
  };

  const shuffleList = () => {
    const items = itemsText
      .split(/\r?\n/)
      .map((s) => s.trim())
      .filter(Boolean);
    if (items.length < 2) return;
    for (let i = items.length - 1; i > 0; i--) {
      const j = getCryptoRandomInt(i + 1);
      const tmp = items[i];
      items[i] = items[j];
      items[j] = tmp;
    }
    setItemsText(items.join("\n"));
    notify("Shuffled list cleanly", "info");
  };

  const rollRange = () => {
    const lo = Math.min(minInt, maxInt);
    const hi = Math.max(minInt, maxInt);
    const span = Math.max(1, hi - lo + 1);
    setRolledInt(lo + getCryptoRandomInt(span));
  };

  return (
    <div className="grid gap-5 lg:grid-cols-2">
      {/* Random Choice / List Shuffler */}
      <div className="studio-card space-y-4 rounded-3xl p-6">
        <div className="flex items-center justify-between">
          <h2 className="font-[family-name:var(--font-display)] text-lg font-bold text-[var(--text-primary)]">
            Random Choice &amp; Shuffler
          </h2>
          <button
            type="button"
            onClick={shuffleList}
            className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1 text-xs font-semibold text-[var(--text-primary)]"
          >
            <Shuffle className="size-3.5" />
            Shuffle
          </button>
        </div>

        <textarea
          rows={6}
          value={itemsText}
          onChange={(e) => setItemsText(e.target.value)}
          placeholder="One option per line…"
          className="w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5 text-xs text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
        />

        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={pickWinner}
            className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-[var(--accent-contrast)]"
          >
            <Dices className="size-4" />
            Pick Random Item
          </button>

          {winner && (
            <span className="rounded-xl border border-[var(--accent)] bg-[var(--accent-soft)] px-3.5 py-1.5 font-[family-name:var(--font-mono)] text-sm font-bold text-[var(--accent)]">
              <DecodeText text={winner} />
            </span>
          )}
        </div>
      </div>

      {/* Range & Dice Roller */}
      <div className="space-y-5">
        <div className="studio-card space-y-4 rounded-3xl p-6">
          <h2 className="font-[family-name:var(--font-display)] text-lg font-bold text-[var(--text-primary)]">
            Cryptographic Number Range
          </h2>
          <div className="grid grid-cols-2 gap-3 text-xs">
            <div>
              <span className="text-[var(--text-muted)]">Minimum</span>
              <input
                type="number"
                value={minInt}
                onChange={(e) => setMinInt(Number(e.target.value))}
                className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 font-[family-name:var(--font-mono)] font-bold"
              />
            </div>
            <div>
              <span className="text-[var(--text-muted)]">Maximum</span>
              <input
                type="number"
                value={maxInt}
                onChange={(e) => setMaxInt(Number(e.target.value))}
                className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 font-[family-name:var(--font-mono)] font-bold"
              />
            </div>
          </div>

          <div className="flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={rollRange}
              className="rounded-xl bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-[var(--accent-contrast)]"
            >
              Generate Number
            </button>
            <span className="font-[family-name:var(--font-mono)] text-2xl font-bold text-[var(--text-primary)]">
              {rolledInt === null ? "—" : <Odometer value={rolledInt} />}
            </span>
          </div>
        </div>

        <div className="studio-card space-y-4 rounded-3xl p-6">
          <h2 className="font-[family-name:var(--font-display)] text-lg font-bold text-[var(--text-primary)]">
            Dice Roller
          </h2>
          <div className="flex flex-wrap gap-1.5 text-xs">
            {[4, 6, 8, 10, 12, 20].map((sides) => (
              <button
                key={sides}
                type="button"
                onClick={() => {
                  setDiceSides(sides);
                  setDiceRoll(1 + getCryptoRandomInt(sides));
                }}
                className={`rounded-xl border px-3 py-1.5 font-[family-name:var(--font-mono)] font-bold ${
                  diceSides === sides
                    ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
                    : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]"
                }`}
              >
                d{sides}
              </button>
            ))}
          </div>
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => setDiceRoll(1 + getCryptoRandomInt(diceSides))}
              className="rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 py-2 text-xs font-semibold text-[var(--text-primary)]"
            >
              Roll d{diceSides}
            </button>
            <span className="font-[family-name:var(--font-mono)] text-3xl font-bold text-[var(--accent)]">
              {diceRoll === null ? "—" : <Odometer value={diceRoll} />}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
